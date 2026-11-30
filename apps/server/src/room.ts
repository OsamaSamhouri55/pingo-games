import { ClientMessage, standings, type ServerMessage } from "@pingo/shared";
import {
  canHostCommand, claimHost, createLobby, createRng, joinLobby, kick, makeHost, moveSeat, roomExpired, setConnected, type Lobby,
} from "@pingo/engine";
import * as mafia from "@pingo/game-mafia";
import * as dakheel from "@pingo/game-dakheel";
import * as sj from "@pingo/game-seen-jeem";
import * as fl from "@pingo/game-fill-the-list";
import * as sh from "@pingo/game-secret-hitler";
import * as bq from "@pingo/game-board-quiz";
import * as ch from "@pingo/game-charades";
import * as wai from "@pingo/game-who-am-i";
import * as dr from "@pingo/game-drawing";
import * as wc from "@pingo/game-word-chain";
import * as fr from "@pingo/game-five-right";
import * as sc from "@pingo/game-scale";
import * as oh from "@pingo/game-one-hint";
import * as au from "@pingo/game-auction";
import * as cp from "@pingo/game-cipher";
import * as lt from "@pingo/game-letters";
import { jsonError } from "./http";

// One Durable Object per room (WebSocket Hibernation API). The server is the referee:
// lobby and game state are saved after every change, and every socket gets only its own view.
const LOBBY_KEY = "lobby";
const GAME_KEY = "game";
const LAST_ACTIVE_KEY = "lastActive";
const OPEN = 1; // WebSocket.readyState OPEN

type Game =
  | { id: "mafia"; state: mafia.MafiaState }          // human narrator
  | { id: "mafiaApp"; state: mafia.auto.AppState }    // the app narrates and referees
  | { id: "dakheel"; state: dakheel.DakheelState }
  | { id: "seenJeem"; state: sj.SJState }
  | { id: "fillList"; state: fl.FLState }
  | { id: "secretHitler"; state: sh.SHState }
  | { id: "boardQuiz"; state: bq.BQState }
  | { id: "charades"; state: ch.CharadesState }
  | { id: "whoAmI"; state: wai.WAIState }
  | { id: "drawing"; state: dr.DrawState }
  | { id: "wordChain"; state: wc.WordChainState }
  | { id: "fiveRight"; state: fr.FiveState }
  | { id: "scale"; state: sc.ScaleState }
  | { id: "oneHint"; state: oh.HintState }
  | { id: "auction"; state: au.AuctionState }
  | { id: "cipher"; state: cp.CipherState }
  | { id: "letters"; state: lt.LettersState };
interface Attachment { playerId: string | null; screen?: boolean; userId?: string | null }

// Secrets stay on the server. Phones and the TV send a secret token; the server keeps only its SHA-256 hash and
// hands out public ids, which are the only ids that appear in lobby broadcasts (SEC-001, SEC-012).
interface Auth { screenHash?: string; screenId?: string; seats: Record<string, string> }
const AUTH_KEY = "auth";

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function seed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

function int(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === "number" ? Math.floor(v) : Number.NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

// Has this game reached its end? (each game keeps its finished flag in a different field)
function gameDone(g: Game): boolean {
  const s = g.state as unknown as Record<string, unknown>;
  switch (g.id) {
    case "seenJeem": return s.round === "done";
    case "fillList": return s.stage === "done";
    case "fiveRight": return s.stage === "done";
    case "auction": return s.stage === "done";
    case "secretHitler": case "mafiaApp": return s.phase === "ended";
    case "boardQuiz": case "charades": case "whoAmI": case "drawing": case "wordChain": case "letters": case "scale": case "oneHint": case "cipher": return !!s.done;
    default: return false;
  }
}

export class Room {
  private roomCode = "";
  private lobby: Lobby | null = null;
  private game: Game | null | undefined = undefined;

  constructor(private state: DurableObjectState, private env: { DB: D1Database }) {
    // Heartbeats are answered by the runtime without waking the room (keeps idle rooms free).
    this.state.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"type":"ping"}', '{"type":"pong"}'));
  }

  private async load(): Promise<Lobby> {
    if (!this.lobby) this.lobby = (await this.state.storage.get<Lobby>(LOBBY_KEY)) ?? createLobby(this.roomCode);
    return this.lobby;
  }
  private async loadGame(): Promise<Game | null> {
    if (this.game === undefined) this.game = (await this.state.storage.get<Game>(GAME_KEY)) ?? null;
    return this.game;
  }
  private async save(lobby: Lobby) {
    this.lobby = lobby;
    await this.state.storage.put({ [LOBBY_KEY]: lobby, [LAST_ACTIVE_KEY]: Date.now() });
  }
  private async loadAuth(): Promise<Auth> {
    return (await this.state.storage.get<Auth>(AUTH_KEY)) ?? { seats: {} };
  }
  private async saveAuth(auth: Auth) {
    await this.state.storage.put({ [AUTH_KEY]: auth });
  }
  private async saveGame(game: Game | null) {
    if (game) await this.state.storage.delete("finished"); // a new game may be saved when it ends
    this.game = game;
    if (game) await this.state.storage.put({ [GAME_KEY]: game, [LAST_ACTIVE_KEY]: Date.now() });
    else await this.state.storage.delete(GAME_KEY);
  }

  // A room nobody has used for 12 hours starts fresh, so old codes never block a new room.
  private async expireIfIdle() {
    const last = await this.state.storage.get<number>(LAST_ACTIVE_KEY);
    if (roomExpired(last, Date.now(), this.state.getWebSockets().length)) {
      await this.state.storage.deleteAll();
      this.lobby = null;
      this.game = undefined;
    }
  }

  // Is this id connected on any socket other than `except`? A phone that reconnects can have
  // its old socket close after the new one joined; that must not mark it offline.
  private isConnected(id: string | null, except?: WebSocket): boolean {
    if (!id) return false;
    return this.state.getWebSockets().some((peer) => {
      if (peer === except || peer.readyState !== OPEN) return false;
      return (peer.deserializeAttachment() as Attachment | null)?.playerId === id;
    });
  }

  async fetch(request: Request): Promise<Response> {
    // Join-with-code check: a room exists once it has a host or players (codes are otherwise free to open).
    if (new URL(request.url).pathname === "/exists") {
      await this.expireIfIdle();
      const lobby = await this.load();
      return Response.json({ exists: !!lobby.hostId || lobby.players.length > 0 });
    }
    if (request.headers.get("Upgrade") !== "websocket") return jsonError(426, "expected_websocket");
    this.roomCode = request.headers.get("x-room-code") ?? this.roomCode;
    await this.expireIfIdle();
    await this.load();
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.state.acceptWebSocket(server);
    server.serializeAttachment({ playerId: null, userId: request.headers.get("x-user-id") } satisfies Attachment);
    return new Response(null, { status: 101, webSocket: client });
  }

  private send(ws: WebSocket, msg: ServerMessage) {
    try { ws.send(JSON.stringify(msg)); } catch { /* socket closing */ }
  }

  // Built per connection: hidden information only goes to sockets allowed to see it.
  private viewFor(game: Game | null, att: Attachment): unknown {
    if (!game) return null;
    const id = att.screen || !att.playerId ? null : att.playerId;
    if (game.id === "mafia") return id ? mafia.playerView(game.state, id) : mafia.hostView(game.state);
    if (game.id === "mafiaApp") return id ? mafia.auto.playerView(game.state, id) : mafia.auto.hostView(game.state);
    if (game.id === "seenJeem") return id ? sj.playerView(game.state, id) : sj.hostView(game.state);
    if (game.id === "fillList") return id ? fl.playerView(game.state, id) : fl.hostView(game.state);
    if (game.id === "secretHitler") return id ? sh.playerView(game.state, id) : sh.hostView(game.state);
    if (game.id === "boardQuiz") return id ? bq.playerView(game.state, id) : bq.hostView(game.state);
    if (game.id === "charades") return id ? ch.playerView(game.state, id) : ch.hostView(game.state);
    if (game.id === "whoAmI") return id ? wai.playerView(game.state, id) : wai.hostView(game.state);
    if (game.id === "drawing") return id ? dr.playerView(game.state, id) : dr.hostView(game.state);
    if (game.id === "wordChain") return id ? wc.playerView(game.state, id) : wc.hostView(game.state);
    if (game.id === "fiveRight") return id ? fr.playerView(game.state, id) : fr.hostView(game.state);
    if (game.id === "scale") return id ? sc.playerView(game.state, id) : sc.hostView(game.state);
    if (game.id === "oneHint") return id ? oh.playerView(game.state, id) : oh.hostView(game.state);
    if (game.id === "auction") return id ? au.playerView(game.state, id) : au.hostView(game.state);
    if (game.id === "cipher") return id ? cp.playerView(game.state, id) : cp.hostView(game.state);
    if (game.id === "letters") return id ? lt.playerView(game.state, id) : lt.hostView(game.state);
    return id ? dakheel.playerView(game.state, id) : dakheel.hostView(game.state);
  }

  // Saves a finished game once: for each logged-in player, the game is recorded and (for Answer Right) the
  // questions used are marked as seen, so they never repeat for that player.
  private async maybeFinish(lobby: Lobby, game: Game | null) {
    if (!game || !gameDone(game)) return;
    if (await this.state.storage.get<boolean>("finished")) return;
    await this.state.storage.put("finished", true);
    const ids = lobby.players.map((p) => p.playerId);
    if (ids.length === 0) return;
    const marks = ids.map(() => "?").join(",");
    const { results } = await this.env.DB.prepare(`SELECT id FROM users WHERE id IN (${marks})`).bind(...ids).all<{ id: string }>();
    const loggedIn = new Set(results.map((r) => r.id));
    const rows = standings(this.viewFor(game, { playerId: null, screen: true }));
    // ended_at is milliseconds (Date.now()), as the web app expects. The column's DEFAULT is seconds: always pass it (OPS-013).
    await this.env.DB.prepare("INSERT INTO saved_games (id, game, room_code, players_json, ended_at, standings_json) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), game.id, lobby.roomCode,
        JSON.stringify(lobby.players.map((p) => ({ name: p.name, userId: loggedIn.has(p.playerId) ? p.playerId : null }))), Date.now(),
        rows ? JSON.stringify(rows) : null).run();
    const keys = loggedIn.size > 0 ? this.usedKeysOf(game) : [];
    if (keys.length > 0) {
      const stmts = [...loggedIn].flatMap((uid) => keys.map((q) => this.env.DB.prepare("INSERT OR IGNORE INTO seen_questions (user_id, question_id) VALUES (?, ?)").bind(uid, q)));
      for (let i = 0; i < stmts.length; i += 90) await this.env.DB.batch(stmts.slice(i, i + 90));
    }
  }

  // Keys of the questions, words, cards, prompts, lists and items a finished game used (stored as "seen" per player).
  private usedKeysOf(game: Game): string[] {
    switch (game.id) {
      case "seenJeem": return sj.questionsUsed(game.state);
      case "boardQuiz": return bq.questionsUsed(game.state);
      case "charades": return game.state.used;
      case "cipher": return game.state.used;
      case "drawing": return game.state.used;
      case "whoAmI": return game.state.used;
      case "fiveRight": return game.state.prompts.map(fr.promptKey);
      case "oneHint": return oh.usedWordKeys(game.state);
      case "fillList": return game.state.listIds.map(fl.listKey);
      case "dakheel": { const k = dakheel.usedItemKey(game.state); return k ? [k] : []; }
      default: return [];
    }
  }

  // Question ids this lobby's logged-in players have already seen.
  private async seenFor(lobby: Lobby): Promise<Set<string>> {
    const ids = lobby.players.map((p) => p.playerId);
    if (ids.length === 0) return new Set();
    const marks = ids.map(() => "?").join(",");
    const { results } = await this.env.DB.prepare(`SELECT question_id AS q FROM seen_questions WHERE user_id IN (${marks})`).bind(...ids).all<{ q: string }>();
    return new Set(results.map((r) => r.q));
  }

  private async broadcast() {
    const lobby = await this.load();
    const game = await this.loadGame();
    await this.maybeFinish(lobby, game);
    const lobbyMsg: ServerMessage = { type: "lobby", roomCode: lobby.roomCode, hostId: lobby.hostId, players: lobby.players };
    for (const peer of this.state.getWebSockets()) {
      const att = peer.deserializeAttachment() as Attachment;
      this.send(peer, lobbyMsg);
      this.send(peer, { type: "game", view: this.viewFor(game, att) });
    }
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
      const auth = await this.loadAuth();
      let playerId: string;
      if (att.userId) {
        // A logged-in player is identified by their account (checked at connect), so they keep their seat on any device.
        playerId = att.userId;
      } else {
        // A guest reclaims a seat only with the secret token it was given. The token is never broadcast.
        const hash = msg.token ? await sha256Hex(msg.token) : null;
        const known = hash ? Object.keys(auth.seats).find((id) => auth.seats[id] === hash) : undefined;
        playerId = known ?? crypto.randomUUID();
        if (hash && !known) {
          auth.seats[playerId] = hash;
          await this.saveAuth(auth);
        }
      }
      const r = joinLobby(await this.load(), playerId, msg.name);
      if (!r.ok) return this.send(ws, { type: "error", message: r.error });
      await this.save(r.lobby);
      ws.serializeAttachment({ playerId, userId: att.userId ?? null } satisfies Attachment);
      this.send(ws, { type: "hello", roomCode: this.roomCode, playerId, rejoined: r.rejoined });
      return this.broadcast();
    }

    if (msg.type === "watch") {
      // Only the screen that holds the secret can act as the TV. The first screen to connect sets the secret.
      const auth = await this.loadAuth();
      const hash = await sha256Hex(msg.token);
      if (!auth.screenHash) {
        auth.screenHash = hash;
        auth.screenId = crypto.randomUUID();
        await this.saveAuth(auth);
      } else if (auth.screenHash !== hash) {
        return this.send(ws, { type: "error", message: "not_allowed" });
      }
      const screenId = auth.screenId!;
      let lobby = await this.load();
      if (msg.claimHost && lobby.hostId !== screenId) {
        const hostIsPlayer = lobby.players.some((p) => p.playerId === lobby.hostId);
        // A screen takes over when there is no host, the host screen is gone, or a phone held it.
        if (!lobby.hostId || hostIsPlayer || !this.isConnected(lobby.hostId, ws)) {
          lobby = claimHost({ ...lobby, hostId: null }, screenId);
          await this.save(lobby);
        }
      }
      ws.serializeAttachment({ playerId: screenId, screen: true } satisfies Attachment);
      this.send(ws, { type: "hello", roomCode: this.roomCode, playerId: screenId, rejoined: false });
      return this.broadcast();
    }

    if (!att.playerId) return this.send(ws, { type: "error", message: "not_joined" });
    const lobby = await this.load();
    // Any big screen opened at /host/CODE runs the game; phones never can.
    const isHost = !!att.screen || canHostCommand(lobby, att.playerId);

    if (msg.type === "host") {
      const next = msg.command === "kick" ? kick(lobby, att.playerId, msg.playerId)
        : msg.command === "makeHost" ? makeHost(lobby, att.playerId, msg.playerId)
        : moveSeat(lobby, att.playerId, msg.playerId, msg.toSeat ?? -1);
      if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
      await this.save(next);
      if (msg.command === "kick") {
        for (const peer of this.state.getWebSockets()) {
          if ((peer.deserializeAttachment() as Attachment).playerId === msg.playerId) this.send(peer, { type: "kicked" });
        }
      }
      return this.broadcast();
    }

    if (msg.type === "start") {
      if (!isHost) return this.send(ws, { type: "error", message: "not_allowed" });
      const players = lobby.players.map((p) => ({ id: p.playerId, name: p.name }));
      const rng = createRng(seed());
      if (msg.game === "mafia") {
        const c = msg.config as Record<string, unknown>;
        const counts = mafia.normaliseCounts(c.counts);
        if (c.mode === "app") {
          const r = mafia.auto.setup(players, counts, mafia.auto.parseRules(c.rules), rng);
          if (!r.ok) return this.send(ws, { type: "error", message: r.error });
          await this.saveGame({ id: "mafiaApp", state: r.state });
        } else {
          const r = mafia.setup(players, { counts, narratorId: String(c.narratorId ?? "") }, rng);
          if (!r.ok) return this.send(ws, { type: "error", message: r.error });
          await this.saveGame({ id: "mafia", state: r.state });
        }
      } else if (msg.game === "letters") {
        const r = lt.setup(players, rng, lt.parseConfig(msg.config), Date.now());
        if (!r.ok) return this.send(ws, { type: "error", message: r.error });
        await this.saveGame({ id: "letters", state: r.state });
      } else if (msg.game === "cipher") {
        const r = cp.setup(players, cp.parseConfig(msg.config), rng, Date.now(), await this.seenFor(lobby));
        if (!r.ok) return this.send(ws, { type: "error", message: r.error });
        await this.saveGame({ id: "cipher", state: r.state });
      } else if (msg.game === "auction") {
        const r = au.setup(players, au.parseConfig(msg.config), rng, Date.now());
        if (!r.ok) return this.send(ws, { type: "error", message: r.error });
        await this.saveGame({ id: "auction", state: r.state });
      } else if (msg.game === "oneHint") {
        const r = oh.setup(players, oh.parseConfig(msg.config), rng, await this.seenFor(lobby));
        if (!r.ok) return this.send(ws, { type: "error", message: r.error });
        await this.saveGame({ id: "oneHint", state: r.state });
      } else if (msg.game === "scale") {
        const r = sc.setup(players, sc.parseConfig(msg.config), rng);
        if (!r.ok) return this.send(ws, { type: "error", message: r.error });
        await this.saveGame({ id: "scale", state: r.state });
      } else if (msg.game === "fiveRight") {
        const r = fr.setup(players, fr.parseConfig(msg.config), rng, Date.now(), await this.seenFor(lobby));
        if (!r.ok) return this.send(ws, { type: "error", message: r.error });
        await this.saveGame({ id: "fiveRight", state: r.state });
      } else if (msg.game === "wordChain") {
        const r = wc.setup(players, wc.parseConfig(msg.config), Date.now());
        if (!r.ok) return this.send(ws, { type: "error", message: r.error });
        await this.saveGame({ id: "wordChain", state: r.state });
      } else if (msg.game === "drawing") {
        const r = dr.setup(players, dr.parseConfig(msg.config), rng, Date.now(), await this.seenFor(lobby));
        if (!r.ok) return this.send(ws, { type: "error", message: r.error });
        await this.saveGame({ id: "drawing", state: r.state });
      } else if (msg.game === "whoAmI") {
        const r = wai.setup(players, wai.parseConfig(msg.config), rng, await this.seenFor(lobby));
        if (!r.ok) return this.send(ws, { type: "error", message: r.error });
        await this.saveGame({ id: "whoAmI", state: r.state });
      } else if (msg.game === "charades") {
        const r = ch.setup(players, ch.parseConfig(msg.config), rng, await this.seenFor(lobby));
        if (!r.ok) return this.send(ws, { type: "error", message: r.error });
        await this.saveGame({ id: "charades", state: r.state });
      } else if (msg.game === "boardQuiz") {
        const r = bq.setup(players, bq.parseConfig(msg.config), rng, await this.seenFor(lobby));
        if (!r.ok) return this.send(ws, { type: "error", message: r.error });
        await this.saveGame({ id: "boardQuiz", state: r.state });
      } else if (msg.game === "secretHitler") {
        const r = sh.setup(players, sh.parseConfig(msg.config), rng);
        if (!r.ok) return this.send(ws, { type: "error", message: r.error });
        await this.saveGame({ id: "secretHitler", state: r.state });
      } else if (msg.game === "fillList") {
        const r = fl.setup(players, fl.parseConfig(msg.config), rng, Date.now(), await this.seenFor(lobby));
        if (!r.ok) return this.send(ws, { type: "error", message: r.error });
        await this.saveGame({ id: "fillList", state: r.state });
      } else if (msg.game === "seenJeem") {
        const r = sj.setup(players, sj.parseConfig(msg.config), rng, Date.now(), await this.seenFor(lobby));
        if (!r.ok) return this.send(ws, { type: "error", message: r.error });
        await this.saveGame({ id: "seenJeem", state: r.state });
      } else if (msg.game === "dakheel") {
        const c = msg.config as Record<string, unknown>;
        const r = dakheel.setup(players, {
          categoryId: typeof c.categoryId === "string" ? c.categoryId : undefined,
          spies: int(c.spies, 1, 20, 1),
          seconds: int(c.seconds, 60, 900, 120),
        }, rng, Date.now(), await this.seenFor(lobby));
        if (!r.ok) return this.send(ws, { type: "error", message: r.error });
        await this.saveGame({ id: "dakheel", state: r.state });
      }
      return this.broadcast();
    }

    if (msg.type === "endGame") {
      if (!isHost) return this.send(ws, { type: "error", message: "not_allowed" });
      await this.saveGame(null);
      return this.broadcast();
    }

    if (msg.type === "action") {
      const game = await this.loadGame();
      if (!game) return this.send(ws, { type: "error", message: "no_game" });
      if (game.id === "mafia") {
        const next = mafia.act(game.state, att.playerId, msg.action, msg.payload);
        if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
        await this.saveGame({ id: "mafia", state: next });
      } else if (game.id === "letters") {
        const next = lt.act(game.state, att.playerId, msg.action, msg.payload, { dictionary: lt.DICTIONARY, now: Date.now(), isHost, rng: createRng(seed()) });
        if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
        await this.saveGame({ id: "letters", state: next });
      } else if (game.id === "cipher") {
        const next = cp.act(game.state, att.playerId, isHost, msg.action, msg.payload, { now: Date.now() });
        if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
        await this.saveGame({ id: "cipher", state: next });
      } else if (game.id === "auction") {
        const next = au.act(game.state, att.playerId, isHost, msg.action, msg.payload, { now: Date.now() });
        if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
        await this.saveGame({ id: "auction", state: next });
      } else if (game.id === "oneHint") {
        const next = oh.act(game.state, att.playerId, isHost, msg.action, msg.payload, { now: Date.now() });
        if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
        await this.saveGame({ id: "oneHint", state: next });
      } else if (game.id === "scale") {
        const next = sc.act(game.state, att.playerId, isHost, msg.action, msg.payload, { now: Date.now() });
        if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
        await this.saveGame({ id: "scale", state: next });
      } else if (game.id === "fiveRight") {
        const next = fr.act(game.state, att.playerId, isHost, msg.action, msg.payload, { now: Date.now() });
        if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
        await this.saveGame({ id: "fiveRight", state: next });
      } else if (game.id === "wordChain") {
        const next = wc.act(game.state, att.playerId, isHost, msg.action, msg.payload, { now: Date.now() });
        if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
        await this.saveGame({ id: "wordChain", state: next });
      } else if (game.id === "drawing") {
        const next = dr.act(game.state, att.playerId, isHost, msg.action, msg.payload, { now: Date.now() });
        if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
        await this.saveGame({ id: "drawing", state: next });
      } else if (game.id === "whoAmI") {
        const next = wai.act(game.state, att.playerId, isHost, msg.action, msg.payload, { rng: createRng(seed()), now: Date.now() });
        if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
        await this.saveGame({ id: "whoAmI", state: next });
      } else if (game.id === "charades") {
        const next = ch.act(game.state, att.playerId, isHost, msg.action, msg.payload, { now: Date.now() });
        if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
        await this.saveGame({ id: "charades", state: next });
      } else if (game.id === "boardQuiz") {
        const next = bq.act(game.state, att.playerId, isHost, msg.action, msg.payload, { now: Date.now() });
        if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
        await this.saveGame({ id: "boardQuiz", state: next });
      } else if (game.id === "secretHitler") {
        const next = sh.act(game.state, att.playerId, isHost, msg.action, msg.payload, { rng: createRng(seed()) });
        if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
        await this.saveGame({ id: "secretHitler", state: next });
      } else if (game.id === "fillList") {
        const next = fl.act(game.state, att.playerId, isHost, msg.action, msg.payload, { now: Date.now(), rng: createRng(seed()) });
        if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
        await this.saveGame({ id: "fillList", state: next });
      } else if (game.id === "seenJeem") {
        const next = sj.act(game.state, att.playerId, isHost, msg.action, msg.payload, { now: Date.now(), rng: createRng(seed()) });
        if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
        await this.saveGame({ id: "seenJeem", state: next });
      } else if (game.id === "mafiaApp") {
        const next = mafia.auto.act(game.state, att.playerId, isHost, msg.action, msg.payload, { now: Date.now(), rng: createRng(seed()) });
        if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
        await this.saveGame({ id: "mafiaApp", state: next });
      } else {
        const next = dakheel.act(game.state, att.playerId, isHost, msg.action, msg.payload);
        if (!next) return this.send(ws, { type: "error", message: "not_allowed" });
        await this.saveGame({ id: "dakheel", state: next });
      }
      return this.broadcast();
    }
  }

  async webSocketClose(ws: WebSocket, _code: number): Promise<void> {
    // Don't call ws.close() here: the client's close code (e.g. 1005) can't be echoed back and would throw.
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
