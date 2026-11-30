import { describe, expect, it } from "vitest";
import { handleAccount, type AccountEnv } from "./accounts";
import { hashToken } from "./auth";

// Success-path tests for deleting an account and removing a game from history (OPS-007).
// The fake D1 understands only the statements these routes run, and applies them to in-memory tables.

type User = { id: string; username: string | null; display_name: string };
type Session = { user_id: string; expires_at: number };
type Saved = { id: string; game: string; players_json: string; standings_json: string | null; ended_at: number };

function fakeState() {
  return {
    users: new Map<string, User>(),
    sessions: new Map<string, Session>(), // keyed by token hash
    seen: new Set<string>(), // "userId|questionId"
    saved: new Map<string, Saved>(),
    links: new Set<string>(), // "userId|gameId": the history link table (PERF-005), written when a game finishes
  };
}

function fakeDb(state: ReturnType<typeof fakeState>): AccountEnv["DB"] {
  const run = (sql: string, args: unknown[]): unknown[] => {
    const s = state;
    if (sql.startsWith("DELETE FROM seen_questions WHERE user_id")) {
      for (const k of [...s.seen]) if (k.startsWith(`${args[0]}|`)) s.seen.delete(k);
      return [];
    }
    if (sql.startsWith("DELETE FROM sessions WHERE user_id")) {
      for (const [h, v] of [...s.sessions]) if (v.user_id === args[0]) s.sessions.delete(h);
      return [];
    }
    if (sql.startsWith("DELETE FROM users WHERE id")) {
      s.users.delete(args[0] as string);
      return [];
    }
    if (sql.startsWith("DELETE FROM saved_game_players WHERE user_id = ? AND game_id = ?")) {
      s.links.delete(`${args[0]}|${args[1]}`);
      return [];
    }
    if (sql.startsWith("DELETE FROM saved_game_players WHERE user_id = ?")) {
      for (const k of [...s.links]) if (k.startsWith(`${args[0]}|`)) s.links.delete(k);
      return [];
    }
    if (sql.startsWith("UPDATE saved_games SET players_json = ? WHERE id = ?")) {
      const g = s.saved.get(args[1] as string);
      if (g) g.players_json = args[0] as string;
      return [];
    }
    throw new Error(`fake db: unsupported write: ${sql}`);
  };
  const read = (sql: string, args: unknown[]): unknown[] => {
    const s = state;
    if (sql.includes("FROM sessions s JOIN users u")) {
      const sess = s.sessions.get(args[0] as string);
      if (!sess || sess.expires_at <= (args[1] as number)) return [];
      const u = s.users.get(sess.user_id);
      return u ? [{ id: u.id, displayName: u.display_name, username: u.username }] : [];
    }
    // games linked to a user through the link table (the only way the routes find them now)
    const linkedGames = (userId: string) => [...s.saved.values()].filter((g) => s.links.has(`${userId}|${g.id}`));
    if (sql.startsWith("SELECT s.id, s.players_json AS players FROM saved_game_players m JOIN saved_games s")) {
      return linkedGames(String(args[0])).map((g) => ({ id: g.id, players: g.players_json }));
    }
    if (sql.startsWith("SELECT players_json AS players FROM saved_games WHERE id")) {
      const g = s.saved.get(args[0] as string);
      return g ? [{ players: g.players_json }] : [];
    }
    if (sql.startsWith("SELECT s.id, s.game, s.ended_at AS endedAt")) {
      return linkedGames(String(args[0]))
        .sort((a, b) => b.ended_at - a.ended_at)
        .slice(0, 10)
        .map((g) => ({ id: g.id, game: g.game, endedAt: g.ended_at, standings: g.standings_json }));
    }
    throw new Error(`fake db: unsupported read: ${sql}`);
  };
  const db = {
    prepare(sql: string) {
      let args: unknown[] = [];
      const stmt = {
        sql,
        bind(...a: unknown[]) { args = a; return stmt; },
        async first<T>(): Promise<T | null> { return (read(sql, args)[0] as T) ?? null; },
        async all<T>(): Promise<{ results: T[] }> { return { results: read(sql, args) as T[] }; },
        async run() { run(sql, args); return { success: true }; },
        _args: () => args,
      };
      return stmt;
    },
    async batch(stmts: Array<{ sql: string; _args: () => unknown[] }>) {
      for (const st of stmts) run(st.sql, st._args());
      return [];
    },
  };
  return db as unknown as AccountEnv["DB"];
}

const TOKEN_A = "a".repeat(64);
const TOKEN_B = "b".repeat(64);

async function setup() {
  const state = fakeState();
  state.users.set("user-a", { id: "user-a", username: "alice_1", display_name: "Alice" });
  state.users.set("user-b", { id: "user-b", username: "bob_22", display_name: "Bob" });
  state.sessions.set(await hashToken(TOKEN_A), { user_id: "user-a", expires_at: Math.floor(Date.now() / 1000) + 3600 });
  state.sessions.set(await hashToken(TOKEN_B), { user_id: "user-b", expires_at: Math.floor(Date.now() / 1000) + 3600 });
  state.seen.add("user-a|q1");
  state.seen.add("user-a|q2");
  state.seen.add("user-b|q9");
  state.saved.set("game-1", {
    id: "game-1",
    game: "scale",
    players_json: JSON.stringify([
      { name: "Alice", userId: "user-a" },
      { name: "Bob", userId: "user-b" },
    ]),
    standings_json: null,
    ended_at: 1700000000000,
  });
  // the links the room writes when the game finishes
  state.links.add("user-a|game-1");
  state.links.add("user-b|game-1");
  const env: AccountEnv = { DB: fakeDb(state) };
  const call = (path: string, init: RequestInit, token?: string) => {
    const headers = new Headers(init.headers);
    if (token) headers.set("cookie", `pingo_session=${token}`);
    const url = new URL(`https://pingoapp.me${path}`);
    return handleAccount(new Request(url, { ...init, headers }), env, url);
  };
  return { state, call };
}

const post = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

describe("delete my data (OPS-007)", () => {
  it("removes the account, its sessions and its seen-question records, and unlinks it from history", async () => {
    const { state, call } = await setup();
    const res = await call("/api/account/delete", post({ confirm: "DELETE" }), TOKEN_A);
    expect(res?.status).toBe(200);
    expect(res?.headers.get("set-cookie")).toContain("Max-Age=0");

    expect(state.users.has("user-a")).toBe(false);
    expect(state.sessions.has(await hashToken(TOKEN_A))).toBe(false);
    expect([...state.seen].some((k) => k.startsWith("user-a|"))).toBe(false);

    // the other player is untouched, and the game stays in their history
    expect(state.users.has("user-b")).toBe(true);
    expect([...state.seen]).toContain("user-b|q9");
    const players = JSON.parse(state.saved.get("game-1")!.players_json) as { name: string; userId: string | null }[];
    expect(players).toEqual([
      { name: "Alice", userId: null },
      { name: "Bob", userId: "user-b" },
    ]);
  });

  it("the deleted session no longer signs anyone in", async () => {
    const { call } = await setup();
    await call("/api/account/delete", post({ confirm: "DELETE" }), TOKEN_A);
    const res = await call("/api/account/games", { method: "GET" }, TOKEN_A);
    expect(res?.status).toBe(401);
  });

  it("does not delete anything without the exact confirmation word", async () => {
    const { state, call } = await setup();
    const res = await call("/api/account/delete", post({ confirm: "delete" }), TOKEN_A);
    expect(res?.status).toBe(400);
    expect(state.users.has("user-a")).toBe(true);
    expect([...state.seen]).toContain("user-a|q1");
  });
});

describe("history: list and remove one game (OPS-007)", () => {
  it("lists a player's finished games, newest first", async () => {
    const { call } = await setup();
    const res = await call("/api/account/games", { method: "GET" }, TOKEN_B);
    expect(res?.status).toBe(200);
    const list = (await res?.json()) as { id: string; game: string }[];
    expect(list.map((g) => g.id)).toEqual(["game-1"]);
  });

  it("removing a game unlinks only the caller; the other player keeps it", async () => {
    const { state, call } = await setup();
    const res = await call("/api/account/games/remove", post({ id: "game-1" }), TOKEN_A);
    expect(res?.status).toBe(200);
    const players = JSON.parse(state.saved.get("game-1")!.players_json) as { name: string; userId: string | null }[];
    expect(players).toEqual([
      { name: "Alice", userId: null },
      { name: "Bob", userId: "user-b" },
    ]);
    const list = (await (await call("/api/account/games", { method: "GET" }, TOKEN_B))?.json()) as { id: string }[];
    expect(list.map((g) => g.id)).toEqual(["game-1"]);
  });

  it("a second removal by the same player is refused as not found", async () => {
    const { call } = await setup();
    await call("/api/account/games/remove", post({ id: "game-1" }), TOKEN_A);
    const res = await call("/api/account/games/remove", post({ id: "game-1" }), TOKEN_A);
    expect(res?.status).toBe(404);
  });
});
