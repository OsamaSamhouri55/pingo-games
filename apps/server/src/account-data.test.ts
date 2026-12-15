import { describe, expect, it } from "vitest";
import { handleAccount, type AccountEnv } from "./accounts";
import { hashToken } from "./auth";
import { createTestDb } from "./test-db";

// Success-path tests for deleting an account and removing a game from history (OPS-007).
// They run against the real migrations on an in-memory SQLite database (see test-db.ts).

const TOKEN_A = "a".repeat(64);
const TOKEN_B = "b".repeat(64);

// The login limiter lives in a Durable Object; the account routes only need it to answer.
const limiterStub = {
  idFromName: (name: string) => name,
  get: () => ({ fetch: async () => Response.json({ ok: true }) }),
} as unknown as AccountEnv["LIMITER"];

async function setup() {
  const { DB, sql } = createTestDb();
  const nowSec = Math.floor(Date.now() / 1000);
  sql.exec(`INSERT INTO users (id, username, display_name) VALUES ('user-a', 'alice_1', 'Alice'), ('user-b', 'bob_22', 'Bob')`);
  sql.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(await hashToken(TOKEN_A), "user-a", nowSec + 3600);
  sql.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(await hashToken(TOKEN_B), "user-b", nowSec + 3600);
  sql.exec(`INSERT INTO seen_questions (user_id, question_id) VALUES ('user-a', 'q1'), ('user-a', 'q2'), ('user-b', 'q9')`);
  sql.prepare("INSERT INTO saved_games (id, game, room_code, players_json, ended_at) VALUES (?, ?, ?, ?, ?)").run(
    "game-1",
    "scale",
    "ABCD",
    JSON.stringify([
      { name: "Alice", userId: "user-a" },
      { name: "Bob", userId: "user-b" },
    ]),
    1700000000000,
  );
  sql.exec(`INSERT INTO saved_game_players (saved_game_id, seat, name, user_id) VALUES ('game-1', 0, 'Alice', 'user-a'), ('game-1', 1, 'Bob', 'user-b')`);

  const env: AccountEnv = { DB, LIMITER: limiterStub };
  const call = (path: string, init: RequestInit, token?: string) => {
    const headers = new Headers(init.headers);
    if (token) headers.set("cookie", `pingo_session=${token}`);
    const url = new URL(`https://pingoapp.me${path}`);
    return handleAccount(new Request(url, { ...init, headers }), env, url);
  };
  const count = (query: string) => (sql.prepare(query).get() as { n: number }).n;
  return { sql, call, count };
}

const post = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

describe("delete my data (OPS-007)", () => {
  // ARCH-036: seen_questions is a legacy table with no writer. It has no foreign key now, so deleting the account leaves it alone.
  it("removes the account and its sessions, leaves the legacy seen_questions table alone, and unlinks the account from history", async () => {
    const { sql, call, count } = await setup();
    const res = await call("/api/account/delete", post({ confirm: "DELETE" }), TOKEN_A);
    expect(res?.status).toBe(200);
    expect(res?.headers.get("set-cookie")).toContain("Max-Age=0");

    expect(count("SELECT COUNT(*) AS n FROM users WHERE id = 'user-a'")).toBe(0);
    expect(count("SELECT COUNT(*) AS n FROM sessions WHERE user_id = 'user-a'")).toBe(0);
    expect(count("SELECT COUNT(*) AS n FROM seen_questions WHERE user_id = 'user-a'")).toBe(2);

    // the other player is untouched and keeps the game in their history
    expect(count("SELECT COUNT(*) AS n FROM users WHERE id = 'user-b'")).toBe(1);
    expect(count("SELECT COUNT(*) AS n FROM seen_questions WHERE user_id = 'user-b'")).toBe(1);
    const seats = sql.prepare("SELECT seat, name, user_id FROM saved_game_players WHERE saved_game_id = 'game-1' ORDER BY seat").all();
    expect(seats).toEqual([
      { seat: 0, name: "Alice", user_id: null },
      { seat: 1, name: "Bob", user_id: "user-b" },
    ]);
    const players = JSON.parse((sql.prepare("SELECT players_json FROM saved_games WHERE id = 'game-1'").get() as { players_json: string }).players_json);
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
    const { call, count } = await setup();
    const res = await call("/api/account/delete", post({ confirm: "delete" }), TOKEN_A);
    expect(res?.status).toBe(400);
    expect(count("SELECT COUNT(*) AS n FROM users WHERE id = 'user-a'")).toBe(1);
    expect(count("SELECT COUNT(*) AS n FROM seen_questions WHERE user_id = 'user-a'")).toBe(2);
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
    const { sql, call } = await setup();
    const res = await call("/api/account/games/remove", post({ id: "game-1" }), TOKEN_A);
    expect(res?.status).toBe(200);
    const seats = sql.prepare("SELECT seat, user_id FROM saved_game_players WHERE saved_game_id = 'game-1' ORDER BY seat").all();
    expect(seats).toEqual([
      { seat: 0, user_id: null },
      { seat: 1, user_id: "user-b" },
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
