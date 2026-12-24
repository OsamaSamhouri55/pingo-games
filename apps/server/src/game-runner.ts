// The game runner (ADR 0003, step 2): loads and saves the running game, writes a finished game's history, and marks
// the questions a lobby has seen. The Room owns the lobby, sockets and the alarm; it passes in what the runner needs.
import type { Lobby } from "@pingo/engine";
import { standings } from "@pingo/shared";
import { FINISH_PENDING_KEY, FINISH_RETRY_MS, LAST_ACTIVE_KEY } from "./room-keys";
import { hostViewOf, isDoneGame, usedKeysOfGame, warmGame, type Game } from "./games";
import { loadSeen, recordSeen } from "./seen";
import { recordEvent } from "./usage-events";

const GAME_KEY = "game";
// The history write of a finished game, stored before it runs, so a failed write can be retried without the game (OPS-010).
const FINISH_PLAN_KEY = "finishPlan";
interface FinishPlan {
  historyId: string; gameId: string; roomCode: string; playersJson: string; endedAt: number; standingsJson: string | null;
  seats: { seat: number; name: string; userId: string | null }[]; accounts: string[]; keys: string[];
}

// What the runner asks of its Room: the lobby, the seat-to-account map, the alarm, and the end of a game.
export interface RunnerHooks {
  lobby(): Promise<Lobby>;
  userOf(playerId: string): Promise<string | null>;
  armAlarm(): Promise<void>;
  gameCleared(): Promise<void>;
}

export class GameRunner {
  private game: Game | null | undefined = undefined;

  constructor(private state: DurableObjectState, private env: { DB: D1Database }, private hooks: RunnerHooks) {}

  // Is a finished game's history write waiting for a retry? The alarm checks this (ARCH-019).
  async finishPending(): Promise<boolean> {
    return !!(await this.state.storage.get<boolean>(FINISH_PENDING_KEY));
  }

  // Forget the cached game (a wiped room has none).
  reset(): void {
    this.game = undefined;
  }

  async loadGame(): Promise<Game | null> {
    if (this.game === undefined) this.game = (await this.state.storage.get<Game>(GAME_KEY)) ?? null;
    await warmGame(this.game?.id);
    return this.game;
  }
  // Every change to the game goes through here, so the finish write happens on the change that ends the game (ARCH-019).
  async saveGame(game: Game | null) {
    // A new game may be saved when it ends, so an old "finished" flag must go. Read first: the flag is only set once a game
    // has finished, so most saves skip the delete write (PERF-015). A pending history plan is kept (OPS-010).
    if (game && (await this.state.storage.get("finished")) !== undefined) await this.state.storage.delete("finished");
    this.game = game;
    if (game) await this.state.storage.put({ [GAME_KEY]: game, [LAST_ACTIVE_KEY]: Date.now() });
    else await this.state.storage.delete(GAME_KEY);
    // SEC-017: removals last only as long as the game they were made in.
    if (!game) await this.hooks.gameCleared();
    await this.hooks.armAlarm();
    await this.finishGame();
  }

  // Writes the finished game's history (once). The history write is kept as a plan before it runs, so a failed write is
  // retried from the plan (OPS-010), even after a new game has started. Failures are retried by the alarm (ARCH-005, ARCH-019).
  async finishGame(): Promise<void> {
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
        const lobby = await this.hooks.lobby();
        if (lobby.players.length === 0) await this.state.storage.put("finished", true);
        else {
          const plan = await this.buildFinish(lobby, game);
          await this.state.storage.put(FINISH_PLAN_KEY, plan);
          await this.writeFinish(plan);
          this.state.waitUntil(recordEvent(this.env.DB, { event: "game_finished", roomCode: plan.roomCode, roomSize: plan.seats.length, detail: plan.gameId }));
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

  // Builds the history plan for a finished game: each seat's account (ARCH-017), the standings, and the questions
  // used. Those are read once and stored, so a retry does not depend on the game still being the current one.
  private async buildFinish(lobby: Lobby, game: Game): Promise<FinishPlan> {
    const accountOf = new Map<string, string>();
    for (const p of lobby.players) { const u = await this.hooks.userOf(p.playerId); if (u) accountOf.set(p.playerId, u); }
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
  async markSeenEarly(game: Game): Promise<void> {
    try {
      const keys = this.usedKeysOf(game);
      if (keys.length === 0) return;
      const lobby = await this.hooks.lobby();
      const users = await Promise.all(lobby.players.map((p) => this.hooks.userOf(p.playerId)));
      const accounts = [...new Set(users.filter((u): u is string => !!u))];
      await recordSeen(this.env.DB, accounts, game.id, keys);
    } catch (e) {
      console.error("marking the questions seen failed", e);
    }
  }

  private usedKeysOf(game: Game): string[] {
    return usedKeysOfGame(game);
  }

  async seenFor(lobby: Lobby): Promise<Set<string>> {
    const users = await Promise.all(lobby.players.map((p) => this.hooks.userOf(p.playerId)));
    return loadSeen(this.env.DB, users.filter((u): u is string => !!u));
  }
}
