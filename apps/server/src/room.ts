import { hashToken } from "./auth";
import { ClientMessage, GAME_MANIFEST, PROTOCOL_VERSION, RELOAD_CLOSE_CODE, standings, type ServerMessage } from "@pingo/shared";
import type { GameView } from "@pingo/shared";
import { drawingFrame } from "@pingo/game-drawing/delta";
import type { Stroke } from "@pingo/game-drawing";
import {
  canHostCommand, claimHost, createLobby, createRng, forgetPlayer, joinLobby, kick, makeHost, moveSeat, ROOM_TTL_MS, roomExpired, setConnected, type Lobby,
} from "@pingo/engine";
import { actOn, adapterFor, warmGame, deadlineOfGame, hostViewOf, isDoneGame, letterWordsFrom, playerViewOf, REGISTRY, usedKeysOfGame, type Game } from "./games";

// Letters checks words against the full list, a public file on the site (apps/web/public/dictionary.txt). It is fetched
// once per isolate and kept (ARCH-024); it is not part of the Worker bundle. Other games check no words.
const NO_WORDS = { has: (_word: string) => false };
let wordText: Promise<string> | null = null;
function loadWordText(origin: string): Promise<string> {
  if (!wordText) {
    wordText = fetch(new URL("/dictionary.txt", origin))
      .then((r) => { if (!r.ok) throw new Error(`dictionary ${r.status}`); return r.text(); })
      .catch((e) => { wordText = null; throw e; });
  }
  return wordText;
}
import { loadSeen, recordSeen } from "./seen";

// One Durable Object per room (WebSocket Hibernation API). The server is the referee:
// lobby and game state are saved after every change, and every socket gets only its own view.
const LOBBY_KEY = "lobby";
const GAME_KEY = "game";
// SEC-017: ids the host removed. The running game still holds them, so they may not act until they join again or the game ends.
const REMOVED_KEY = "removed";
// ARCH-019: a finished game whose history write failed is retried by the alarm after this many milliseconds.
const FINISH_PENDING_KEY = "finishPending";
const FINISH_RETRY_MS = 5000;
// The history write of a finished game, stored before it runs, so a failed write can be retried without the game (OPS-010).
const FINISH_PLAN_KEY = "finishPlan";
interface FinishPlan {
  historyId: string; gameId: string; roomCode: string; playersJson: string; endedAt: number; standingsJson: string | null;
  seats: { seat: number; name: string; userId: string | null }[]; accounts: string[]; keys: string[];
}
const LAST_ACTIVE_KEY = "lastActive";
const OPEN = 1; // WebSocket.readyState OPEN

// drawSeq: the last drawing stroke this socket was sent (PERF-004). Absent until a drawing is sent.
interface Attachment { playerId: string | null; screen?: boolean; userId?: string | null; screenToken?: string | null; proto?: number; drawSeq?: number }
// Account that holds the host screen, so only that account can take the host role back (SEC-001).
const HOST_USER_KEY = "hostUserId";

function seed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

export class Room {
  private roomCode = "";
  private lobby: Lobby | null = null;
  private game: Game | null | undefined = undefined;

  constructor(private state: DurableObjectState, private env: { DB: D1Database; PUBLIC_ORIGIN?: string }) {
    // Heartbeats are answered by the runtime without waking the room (keeps idle rooms free).
    this.state.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"type":"ping"}', '{"type":"pong"}'));
  }

  private async load(): Promise<Lobby> {
    if (!this.lobby) this.lobby = (await this.state.storage.get<Lobby>(LOBBY_KEY)) ?? createLobby(this.roomCode);
    return this.lobby;
  }
  private async loadGame(): Promise<Game | null> {
    if (this.game === undefined) this.game = (await this.state.storage.get<Game>(GAME_KEY)) ?? null;
    await warmGame(this.game?.id);
    return this.game;
  }
  private async save(lobby: Lobby) {
    this.lobby = lobby;
    await this.state.storage.put({ [LOBBY_KEY]: lobby, [LAST_ACTIVE_KEY]: Date.now() });
    // The idle check needs an alarm even when no game is running (PERF-016).
    await this.armAlarm();
  }
  // Every change to the game goes through here, so the finish write happens on the change that ends the game (ARCH-019).
  private async saveGame(game: Game | null) {
    // A new game may be saved when it ends, so an old "finished" flag must go. Read first: the flag is only set once a game
    // has finished, so most saves skip the delete write (PERF-015). A pending history plan is kept (OPS-010).
    if (game && (await this.state.storage.get("finished")) !== undefined) await this.state.storage.delete("finished");
    this.game = game;
    if (game) await this.state.storage.put({ [GAME_KEY]: game, [LAST_ACTIVE_KEY]: Date.now() });
    else await this.state.storage.delete(GAME_KEY);
    // SEC-017: removals last only as long as the game they were made in.
    if (!game) await this.state.storage.delete(REMOVED_KEY);
    await this.scheduleTimer(game);
    await this.finishGame();
  }

  // Writes the finished game's history (once). The history write is kept as a plan before it runs, so a failed write is
  // retried from the plan (OPS-010), even after a new game has started. Failures are retried by the alarm (ARCH-005, ARCH-019).
  private async finishGame(): Promise<void> {
    try {
      // A plan from an earlier failed write goes first. It needs no game state, so the game may have changed since.
      const game = await this.loadGame();
      const pending = await this.state.storage.get<FinishPlan>(FINISH_PLAN_KEY);
      if (pending) {
        await this.writeFinish(pending);
        await this.state.storage.delete(FINISH_PLAN_KEY);
        // The plan is this game's history: it is now written, so the game is finished and must not be written again.
        if (game && pending.gameId === game.id) await this.state.storage.put("finished", true);
      }
      if (game && isDoneGame(game) && !(await this.state.storage.get<boolean>("finished"))) {
        const lobby = await this.load();
        if (lobby.players.length === 0) await this.state.storage.put("finished", true);
        else {
          const plan = await this.buildFinish(lobby, game);
          await this.state.storage.put(FINISH_PLAN_KEY, plan);
          await this.writeFinish(plan);
          await this.state.storage.delete(FINISH_PLAN_KEY);
          await this.state.storage.put("finished", true);
        }
      }
      await this.state.storage.delete(FINISH_PENDING_KEY);
    } catch (e) {
      console.error("saving the finished game failed; will retry", e);
      await this.state.storage.put(FINISH_PENDING_KEY, true);
      await this.state.storage.setAlarm(Date.now() + FINISH_RETRY_MS);
    }
  }

  // Writes a stored plan. Every write repeats safely: ON CONFLICT DO NOTHING, INSERT OR IGNORE and an upsert.
  private async writeFinish(plan: FinishPlan): Promise<void> {
    await this.env.DB.prepare("INSERT INTO saved_games (id, game, room_code, players_json, ended_at, standings_json) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING")
      .bind(plan.historyId, plan.gameId, plan.roomCode, plan.playersJson, plan.endedAt, plan.standingsJson).run();
    if (plan.seats.length > 0) {
      await this.env.DB.batch(plan.seats.map((s) =>
        this.env.DB.prepare("INSERT OR IGNORE INTO saved_game_players (saved_game_id, seat, name, user_id) VALUES (?, ?, ?, ?)")
          .bind(plan.historyId, s.seat, s.name, s.userId)));
    }
    // One row per player per game (ARCH-008): the keys are added to what that player has seen.
    await recordSeen(this.env.DB, plan.accounts, plan.gameId, plan.keys);
  }

  // The room has one alarm (ARCH-020). It wakes at the earliest of: the running round's deadline, a retry of a failed
  // history write, or the idle check (PERF-016). A room with none of these has no alarm.
  private async scheduleTimer(_game: Game | null): Promise<void> {
    await this.armAlarm();
  }

  // Sets the one alarm for the next thing the room has to do.
  // `allowOverdue`: a deadline already past still wakes the room at once. The alarm handler passes false, because a
  // timeout it has just refused would otherwise wake the room again at once, forever.
  private async armAlarm(allowOverdue = true): Promise<void> {
    const now = Date.now();
    // BIZ-010: an open TV does not keep an idle room alive, so the idle check is always 12 hours after the last activity.
    const last = (await this.state.storage.get<number>(LAST_ACTIVE_KEY)) ?? now;
    const idleAt = last + ROOM_TTL_MS;
    const wakes = [idleAt];
    const game = await this.loadGame();
    const roundAt = game ? deadlineOfGame(game) : null;
    if (roundAt !== null && (allowOverdue || roundAt > now)) wakes.push(roundAt);
    if (await this.state.storage.get<boolean>(FINISH_PENDING_KEY)) wakes.push(now + FINISH_RETRY_MS);
    await this.state.storage.setAlarm(Math.min(...wakes));
  }

  // The alarm: first the idle check (a room nobody has used for 12 hours is wiped), then the due work, then the next wake-up.
  async alarm(): Promise<void> {
    const last = await this.state.storage.get<number>(LAST_ACTIVE_KEY);
    if (roomExpired(last, Date.now())) {
      await this.wipeRoom();
      return;
    }
    await this.runDueWork();
    await this.armAlarm(false);
  }

  // The deadline passed: the server ends the round, as the host would, without waiting for a client's timeout report.
  // The game's own clock check decides whether the timeout is valid; a refused timeout starts no new timer.
  private async runDueWork(): Promise<void> {
    // A finished game's history write failed: retry it. A finished game has no round timer, so nothing else waits on this alarm.
    if (await this.state.storage.get<boolean>(FINISH_PENDING_KEY)) { await this.finishGame(); return; }
    const game = await this.loadGame();
    if (!game) return;
    const at = deadlineOfGame(game);
    if (at === null || Date.now() < at) return;
    const lobby = await this.load();
    const next = actOn(game, { dictionary: NO_WORDS, actorId: lobby.hostId ?? "", isHost: true, action: "timeout", payload: undefined, now: Date.now(), rng: () => createRng(seed()) });
    if (!next) return;
    await this.saveGame(next);
    await this.broadcast();
  }

  // A room nobody has used for 12 hours starts fresh, so old codes never block a new room.
  private async expireIfIdle() {
    const last = await this.state.storage.get<number>(LAST_ACTIVE_KEY);
    if (roomExpired(last, Date.now())) await this.wipeRoom();
  }

  // BIZ-010: an idle room is wiped and every open socket (a TV left open) is closed, so the screen learns the room has closed.
  private async wipeRoom(): Promise<void> {
    // PERF-018: a closed room's membership rows go too, so deleting an account is not left calling rooms that no longer exist.
    try { await this.env.DB.prepare("DELETE FROM room_members WHERE room_code = ?").bind(this.roomCode).run(); } catch { /* table not migrated yet */ }
    await this.state.storage.deleteAll();
    this.lobby = null;
    this.game = undefined;
    for (const ws of this.state.getWebSockets()) ws.close(4000, "room_closed");
  }

  // Is this id connected on any socket other than `except`? A phone that reconnects can have
  // its old socket close after the new one joined; that must not mark it offline.
  private isConnected(id: string | null, except?: WebSocket): boolean {
    if (!id) return false;
    return this.state.getWebSockets().some((peer) => {
      if (peer === except || peer.readyState !== OPEN) return false;
      const a = peer.deserializeAttachment() as Attachment | null;
      return a?.playerId === id || (!!a?.screen && a.screenToken === id);
    });
  }

  async fetch(request: Request): Promise<Response> {
    // Health check from the Worker (OPS-012). Answered before any storage is read, so a check never loads or writes a room.
    if (new URL(request.url).pathname === "/health") return Response.json({ ok: true });
    // Internal, from the Worker when an account is deleted: removes that player from this room (OPS-008).
    if (new URL(request.url).pathname === "/forget") {
      const body = (await request.json().catch(() => null)) as { userId?: string } | null;
      if (!body?.userId) return Response.json({ ok: false }, { status: 400 });
      await this.forget(body.userId);
      return Response.json({ ok: true });
    }
    // Internal, from the Worker when an account signs out: its sockets here close. Its seat stays, so it can come back (SEC-006).
    if (new URL(request.url).pathname === "/signout") {
      const body = (await request.json().catch(() => null)) as { userId?: string } | null;
      if (!body?.userId) return Response.json({ ok: false }, { status: 400 });
      for (const peer of this.state.getWebSockets()) {
        const a = peer.deserializeAttachment() as Attachment;
        if (a.userId !== body.userId) continue;
        peer.serializeAttachment({ ...a, userId: null } satisfies Attachment);
        try { peer.close(1000, "signed out"); } catch { /* already closing */ }
      }
      return Response.json({ ok: true });
    }
    // Join-with-code check: a room exists once it has a host or players (codes are otherwise free to open).
    if (new URL(request.url).pathname === "/exists") {
      await this.expireIfIdle();
      const lobby = await this.load();
      return Response.json({ exists: !!lobby.hostId || lobby.players.length > 0 });
    }
    if (request.headers.get("Upgrade") !== "websocket") return Response.json({ error: "expected_websocket" }, { status: 426 });
    const clientProto = Number(request.headers.get("x-protocol") ?? 1);
    if (clientProto > PROTOCOL_VERSION) {
      // OPS-005: this client is newer than the server. Accept, then close with 4426 so the client reloads for the new Worker.
      const refused = new WebSocketPair();
      const [refusedClient, refusedServer] = Object.values(refused);
      refusedServer.accept();
      refusedServer.close(RELOAD_CLOSE_CODE, "reload_required");
      return new Response(null, { status: 101, webSocket: refusedClient });
    }
    this.roomCode = request.headers.get("x-room-code") ?? this.roomCode;
    await this.expireIfIdle();
    await this.load();
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.state.acceptWebSocket(server);
    server.serializeAttachment({ playerId: null, userId: request.headers.get("x-user-id"), proto: Number(request.headers.get("x-protocol") ?? 1) } satisfies Attachment);
    return new Response(null, { status: 101, webSocket: client });
  }

  // Removes an account's player and closes its sockets. The room keeps its game state; see the report for the open part.
  private async forget(userId: string) {
    const lobby = await this.load();
    const map = await this.seatMap();
    const seat = map[userId];
    const next = seat ? forgetPlayer(lobby, seat) : lobby;
    if (seat) { delete map[userId]; await this.state.storage.put("seats", map); }
    // A game in progress ends when a seated player deletes their account: it cannot go on without them, and it keeps
    // no part of them (OPS-008). The game is not saved to history, as with the host's end-game.
    const endedGame = !!seat && !!(await this.loadGame());
    if (endedGame) await this.saveGame(null);
    const changed = next !== lobby || endedGame;
    if (changed) await this.save(next);
    for (const peer of this.state.getWebSockets()) {
      const a = peer.deserializeAttachment() as Attachment;
      if (a.userId !== userId && (!seat || a.playerId !== seat)) continue;
      peer.serializeAttachment({ playerId: null, screen: a.screen, userId: null, screenToken: a.screenToken ?? null, proto: a.proto } satisfies Attachment);
      this.send(peer, { type: "kicked" });
      try { peer.close(1000, "account deleted"); } catch { /* already closing */ }
    }
    if (changed) await this.broadcast();
  }

  private send(ws: WebSocket, msg: ServerMessage) {
    this.sendFrame(ws, JSON.stringify(msg));
  }

  private sendFrame(ws: WebSocket, frame: string) {
    try { ws.send(frame); } catch { /* socket closing */ }
  }

  // Built per connection: hidden information only goes to sockets allowed to see it.
  private viewFor(game: Game | null, att: Attachment, hostToken: string | null): GameView | null {
    if (!game) return null;
    // A socket that has not joined and is not a screen gets no game view: the same as no game (ARCH-004).
    if (!att.screen && !att.playerId) return null;
    // LEAD-001 / ARCH-004: the host view goes only to the screen that holds the host token. Other screens get nothing.
    if (att.screen) return att.screenToken !== undefined && att.screenToken === hostToken ? hostViewOf(game) : null;
    return playerViewOf(game, att.playerId!);
  }

  // Builds the history plan for a finished game: each seat's account (ARCH-017), the standings, and the questions
  // used. Those are read once and stored, so a retry does not depend on the game still being the current one.
  private async buildFinish(lobby: Lobby, game: Game): Promise<FinishPlan> {
    const accountOf = new Map<string, string>();
    for (const p of lobby.players) { const u = await this.userOf(p.playerId); if (u) accountOf.set(p.playerId, u); }
    const accounts = [...new Set(accountOf.values())];
    const loggedIn = new Set<string>();
    for (let i = 0; i < accounts.length; i += 90) {
      const part = accounts.slice(i, i + 90);
      const { results } = await this.env.DB.prepare(`SELECT id FROM users WHERE id IN (${part.map(() => "?").join(",")})`).bind(...part).all<{ id: string }>();
      for (const r of results) loggedIn.add(r.id);
    }
    const kept = (playerId: string) => { const u = accountOf.get(playerId); return u && loggedIn.has(u) ? u : null; };
    // Standings are computed inside the Room, not sent to a socket, so they read the host view directly.
    const rows = standings(game ? hostViewOf(game) : null);
    return {
      historyId: crypto.randomUUID(),
      gameId: game.id,
      roomCode: lobby.roomCode,
      playersJson: JSON.stringify(lobby.players.map((p) => ({ name: p.name, userId: kept(p.playerId) }))),
      endedAt: Date.now(),
      standingsJson: rows ? JSON.stringify(rows) : null,
      seats: lobby.players.map((p, seat) => ({ seat, name: p.name, userId: kept(p.playerId) })),
      accounts: [...loggedIn],
      keys: loggedIn.size > 0 ? this.usedKeysOf(game) : [],
    };
  }

  // Keys of the questions, words, cards, prompts, lists and items a finished game used (stored as "seen" per player).
  // A game ended early by the host: the questions it used are recorded for each signed-in player, as a finished game records them.
  private async markSeenEarly(game: Game): Promise<void> {
    try {
      const keys = this.usedKeysOf(game);
      if (keys.length === 0) return;
      const lobby = await this.load();
      const users = await Promise.all(lobby.players.map((p) => this.userOf(p.playerId)));
      const accounts = [...new Set(users.filter((u): u is string => !!u))];
      await recordSeen(this.env.DB, accounts, game.id, keys);
    } catch (e) {
      console.error("marking the questions seen failed", e);
    }
  }

  private usedKeysOf(game: Game): string[] {
    return usedKeysOfGame(game);
  }

  // Question ids this lobby's logged-in players have already seen.
  // ARCH-017: a seat id is random per room and never an account id. The map from account to seat lives in storage.
  private async seatMap(): Promise<Record<string, string>> {
    return (await this.state.storage.get<Record<string, string>>("seats")) ?? {};
  }
  private async seatFor(userId: string): Promise<string> {
    const map = await this.seatMap();
    if (map[userId]) return map[userId];
    map[userId] = crypto.randomUUID();
    await this.state.storage.put("seats", map);
    return map[userId];
  }
  // A guest's seat (SEC-012). A known resume secret gives back its seat. A seat from before secrets existed is claimed once
  // with its id (the transition), and gets a secret. Anything else is a new seat. The map is saved only if the join works.
  private async guestSeat(token: string | undefined): Promise<{ seat: string; resume?: string; persist?: () => Promise<void> }> {
    const guests = (await this.state.storage.get<Record<string, string>>("guests")) ?? {};
    if (token) {
      const seatOfSecret = guests[await hashToken(token)];
      if (seatOfSecret) return { seat: seatOfSecret };
      const seats = Object.values(guests);
      const legacy = (await this.load()).players.some((p) => p.playerId === token) && !seats.includes(token);
      if (legacy) return this.issueGuest(guests, token);
    }
    return this.issueGuest(guests, crypto.randomUUID());
  }

  private async issueGuest(guests: Record<string, string>, seat: string) {
    const resume = crypto.randomUUID();
    const next = { ...guests, [await hashToken(resume)]: seat };
    return { seat, resume, persist: () => this.state.storage.put("guests", next).then(() => undefined) };
  }

  // The account behind a seat, or null for a guest (or a seat from before this change).
  private async userOf(playerId: string): Promise<string | null> {
    const map = await this.seatMap();
    return Object.keys(map).find((u) => map[u] === playerId) ?? null;
  }

  private async seenFor(lobby: Lobby): Promise<Set<string>> {
    const users = await Promise.all(lobby.players.map((p) => this.userOf(p.playerId)));
    return loadSeen(this.env.DB, users.filter((u): u is string => !!u));
  }

  private async removedIds(): Promise<string[]> {
    return (await this.state.storage.get<string[]>(REMOVED_KEY)) ?? [];
  }

  private async rememberRemoved(playerId: string) {
    await this.state.storage.put(REMOVED_KEY, [...(await this.removedIds()), playerId]);
  }

  private async forgetRemoved(playerId: string) {
    const ids = await this.removedIds();
    if (ids.includes(playerId)) await this.state.storage.put(REMOVED_KEY, ids.filter((id) => id !== playerId));
  }

  private async broadcast() {
    const lobby = await this.load();
    const game = await this.loadGame();
    // A TV's host token is a secret: only the TV that holds it sees it. Everyone else gets the host's player id, if any.
    const playerHost = lobby.players.some((p) => p.playerId === lobby.hostId) ? lobby.hostId : null;
    const lobbyFrames = new Map<string, string>();
    for (const peer of this.state.getWebSockets()) {
      const att = peer.deserializeAttachment() as Attachment;
      const ownsHost = !!att.screen && att.screenToken === lobby.hostId;
      const hostId = ownsHost ? lobby.hostId : playerHost;
      if ((att.proto ?? 1) >= 2) {
        // One message, so the client renders once (PERF-014).
        this.send(peer, { type: "room", roomCode: lobby.roomCode, hostId, players: lobby.players, ...this.gameFieldsFor(peer, game, att, lobby.hostId) });
        continue;
      }
      // The lobby frame depends only on the host id this socket may see, so it is serialised once per id (PERF-013).
      const key = hostId ?? "";
      let frame = lobbyFrames.get(key);
      if (frame === undefined) {
        frame = JSON.stringify({ type: "lobby", roomCode: lobby.roomCode, hostId, players: lobby.players } satisfies ServerMessage);
        lobbyFrames.set(key, frame);
      }
      this.sendFrame(peer, frame);
      this.send(peer, { type: "game", ...this.gameFieldsFor(peer, game, att, lobby.hostId) });
    }
  }

  // The game part of a message for one socket. A drawing sends only the strokes that socket has not seen (PERF-004).
  private gameFieldsFor(peer: WebSocket, game: Game | null, att: Attachment, hostToken: string | null): { view: GameView | null; strokeDelta?: { after: number; strokes: Stroke[] } } {
    const view = this.viewFor(game, att, hostToken);
    if (game?.id !== "drawing" || !view || typeof view !== "object" || !Array.isArray((view as { strokes?: unknown }).strokes)) {
      return { view };
    }
    const frame = drawingFrame(view as unknown as { strokes: Stroke[] }, att.drawSeq);
    peer.serializeAttachment({ ...att, drawSeq: frame.lastSeq } satisfies Attachment);
    return frame.strokeDelta ? { view: frame.view as unknown as GameView, strokeDelta: frame.strokeDelta } : { view: frame.view as unknown as GameView };
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw));
    } catch {
      return this.send(ws, { type: "error", message: "bad_json" });
    }
    const result = ClientMessage.safeParse(parsed);
    if (!result.success) return this.send(ws, { type: "error", message: "invalid_message" });
    const msg = result.data;
    const att = ws.deserializeAttachment() as Attachment;

    if (msg.type === "ping") return this.send(ws, { type: "pong" });

    if (msg.type === "join") {
      // A logged-in player is identified by their account, so they keep their seat on any device.
      // ARCH-017: an account gets a random seat id for this room (kept across reconnects); guests keep their token.
      // A guest may not claim a seat that belongs to an account: the seat id is public in lobby broadcasts (SEC-012).
      if (!att.userId && msg.token && Object.values(await this.seatMap()).includes(msg.token)) {
        return this.send(ws, { type: "error", message: "not_allowed" });
      }
      // A guest's seat is kept by a secret the server issued (SEC-012): the seat id is public, the secret is not.
      const guest = att.userId ? null : await this.guestSeat(msg.token);
      const playerId = att.userId ? await this.seatFor(att.userId) : guest!.seat;
      const r = joinLobby(await this.load(), playerId, msg.name);
      if (!r.ok) return this.send(ws, { type: "error", message: r.error });
      if (guest?.persist) await guest.persist();
      // SEC-017: a removed player who joins again may play the running game again (owner decision, 9 Dec 2026).
      await this.forgetRemoved(playerId);
      await this.save(r.lobby);
      // Remember which rooms a signed-in player is in, so deleting the account can reach them (OPS-008).
      if (att.userId) {
        try { await this.env.DB.prepare("INSERT OR IGNORE INTO room_members (user_id, room_code) VALUES (?, ?)").bind(att.userId, this.roomCode).run(); } catch { /* table not migrated yet */ }
      }
      ws.serializeAttachment({ playerId, userId: att.userId ?? null, proto: att.proto } satisfies Attachment);
      // The resume secret goes to this device only, and only when it was just issued.
      this.send(ws, { type: "hello", roomCode: this.roomCode, playerId, rejoined: r.rejoined, resumeToken: guest?.resume });
      return this.broadcast();
    }

    if (msg.type === "watch") {
      let lobby = await this.load();
      // A screen token must never be a seated player's id: a watcher would then act with that player's powers (SEC-001, SEC-012).
      if (lobby.players.some((p) => p.playerId === msg.token) || (await this.removedIds()).includes(msg.token)) return this.send(ws, { type: "error", message: "not_allowed" });
      if (msg.claimHost && lobby.hostId !== msg.token) {
        const hostIsPlayer = lobby.players.some((p) => p.playerId === lobby.hostId);
        // A screen takes over when there is no host, the host screen is gone, or a phone held it.
        const hostGone = !lobby.hostId || hostIsPlayer || !this.isConnected(lobby.hostId, ws);
        // Only the account that held the host role may take it back (SEC-018). A guest host has no account, so nobody but
        // its own screen (the token check above) can resume it, and an empty seat is never handed to a stranger.
        const hostSeat = lobby.hostId;
        const owner = hostIsPlayer && hostSeat ? ((await this.userOf(hostSeat)) ?? hostSeat) : ((await this.state.storage.get<string | null>(HOST_USER_KEY)) ?? null);
        // A brand-new room (no host and no owner yet) can be claimed by its first screen.
        const brandNew = !lobby.hostId && !lobby.ownerId;
        if (hostGone && (brandNew || (owner !== null && owner === att.userId))) {
          lobby = claimHost({ ...lobby, hostId: null }, msg.token);
          await this.save(lobby);
          await this.state.storage.put(HOST_USER_KEY, att.userId ?? null);
        }
      }
      // The screen is not a seat: it carries its token only as a screen identity and is host only while it holds that token.
      ws.serializeAttachment({ playerId: null, screen: true, userId: att.userId ?? null, screenToken: msg.token, proto: att.proto } satisfies Attachment);
      this.send(ws, { type: "hello", roomCode: this.roomCode, playerId: msg.token, rejoined: false });
      return this.broadcast();
    }

    // The id that acts: a seated player's id, or a screen's token.
    const actorId = att.screen ? (att.screenToken ?? null) : att.playerId;
    if (!actorId) return this.send(ws, { type: "error", message: "not_joined" });
    // SEC-017: a player removed mid-game may not act in that game, from their old socket or a watch socket.
    if (msg.type === "action" && (await this.removedIds()).includes(actorId)) return this.send(ws, { type: "error", message: "not_allowed" });
    const lobby = await this.load();
    // Only the screen that holds the host role runs the game; a screen that is not host cannot.
    const isHost = att.screen ? actorId === lobby.hostId : canHostCommand(lobby, actorId);

    if (msg.type === "host") {
      const next = msg.command === "kick" ? kick(lobby, actorId, msg.playerId)
        : msg.command === "makeHost" ? makeHost(lobby, actorId, msg.playerId)
        : moveSeat(lobby, actorId, msg.playerId, msg.toSeat ?? -1);
      if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
      await this.save(next);
      if (msg.command === "kick") {
        await this.rememberRemoved(msg.playerId);
        for (const peer of this.state.getWebSockets()) {
          if ((peer.deserializeAttachment() as Attachment).playerId === msg.playerId) this.send(peer, { type: "kicked" });
        }
      }
      return this.broadcast();
    }

    if (msg.type === "start") {
      if (!isHost) return this.send(ws, { type: "error", message: "not_allowed" });
      // A public room only offers games whose licence allows it (ARCH-026). Private rooms are not checked.
      if (lobby.visibility === "public" && !GAME_MANIFEST[msg.game].publicAllowed) return this.send(ws, { type: "error", message: "game_not_public" });
      const players = lobby.players.map((p) => ({ id: p.playerId, name: p.name }));
      await warmGame(msg.game);
      const adapter = REGISTRY[msg.game];
      // Only games whose setup reads the seen set load it (no D1 read for the others).
      const seen = adapter.usesSeen ? await this.seenFor(lobby) : new Set<string>();
      const r = adapter.setup({ players, config: msg.config, rng: createRng(seed()), now: Date.now(), seen });
      if (!r.ok) return this.send(ws, { type: "error", message: r.error });
      await this.state.storage.delete(REMOVED_KEY);
      await this.saveGame(r.game);
      return this.broadcast();
    }

    if (msg.type === "endGame") {
      if (!isHost) return this.send(ws, { type: "error", message: "not_allowed" });
      // Questions used before the host ends the game are marked seen, as when a game finishes (BIZ-016).
      const running = await this.loadGame();
      if (running && !isDoneGame(running)) await this.markSeenEarly(running);
      await this.saveGame(null);
      return this.broadcast();
    }

    if (msg.type === "action") {
      const game = await this.loadGame();
      if (!game) return this.send(ws, { type: "error", message: "no_game" });
      let dictionary = NO_WORDS;
      if (adapterFor(game)?.needs === "dictionary") {
        try { dictionary = letterWordsFrom(await loadWordText(this.env.PUBLIC_ORIGIN ?? "https://pingoapp.me")); }
        catch { return this.send(ws, { type: "error", message: "dictionary_unavailable" }); }
      }
      const next = actOn(game, { dictionary, actorId, isHost, action: msg.action, payload: msg.payload, now: Date.now(), rng: () => createRng(seed()) });
      if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
      await this.saveGame(next);
      return this.broadcast();
    }
  }

  async webSocketClose(ws: WebSocket, _code: number): Promise<void> {
    // Don't call ws.close() here: the client's close code (e.g. 1005) can't be echoed back and would throw.
    // A wiped room (BIZ-010) has no activity mark. A late close must not save a new, empty room over it.
    if (!(await this.state.storage.get(LAST_ACTIVE_KEY))) return;
    const att = ws.deserializeAttachment() as Attachment | null;
    // Keep the seat; mark offline (greyed out on the TV) only if no other socket of theirs is still open.
    if (att?.playerId && !att.screen && !this.isConnected(att.playerId, ws)) {
      await this.save(setConnected(await this.load(), att.playerId, false));
      await this.broadcast();
    }
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.webSocketClose(ws, 1006);
  }
}
