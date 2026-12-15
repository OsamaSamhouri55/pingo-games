// OPS-034: deleting an account is all or nothing. If the batch that removes the account fails, the game history must
// still link to the account and no room may have been told to forget it.
import { describe, expect, it } from "vitest";
import { handleAccount, type AccountEnv } from "./accounts";
import { hashToken } from "./auth";
import { createTestDb } from "./test-db";

const TOKEN_A = "a".repeat(64);
const limiterStub = {
  idFromName: (name: string) => name,
  get: () => ({ fetch: async () => Response.json({ ok: true }) }),
} as unknown as AccountEnv["LIMITER"];

describe("deleting an account is atomic (OPS-034)", () => {
  it("if the batch fails, the history still links to the account and no room is told", async () => {
    const { DB, sql } = createTestDb();
    const nowSec = Math.floor(Date.now() / 1000);
    sql.exec(`INSERT INTO users (id, username, display_name) VALUES ('user-a', 'alice_1', 'Alice'), ('user-b', 'bob_22', 'Bob')`);
    sql.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(await hashToken(TOKEN_A), "user-a", nowSec + 3600);
    sql.prepare("INSERT INTO saved_games (id, game, room_code, players_json, ended_at) VALUES (?, ?, ?, ?, ?)").run(
      "game-1", "scale", "ABCD",
      JSON.stringify([{ name: "Alice", userId: "user-a" }, { name: "Bob", userId: "user-b" }]),
      1700000000000,
    );
    sql.exec(`INSERT INTO saved_game_players (saved_game_id, seat, name, user_id) VALUES ('game-1', 0, 'Alice', 'user-a'), ('game-1', 1, 'Bob', 'user-b')`);
    sql.prepare("INSERT INTO room_members (user_id, room_code) VALUES (?, ?)").run("user-a", "ABCD");

    let roomCalls = 0;
    const ROOM = {
      idFromName: (name: string) => name,
      get: () => ({ fetch: async () => { roomCalls++; return new Response("ok"); } }),
    };
    // Every statement works except the batch, which is where the account's rows are removed.
    const failingDb = { prepare: (q: string) => DB.prepare(q), batch: async () => { throw new Error("injected batch failure"); } } as unknown as D1Database;
    const env = { DB: failingDb, LIMITER: limiterStub, ROOM } as unknown as AccountEnv;
    const url = new URL("https://pingoapp.me/api/account/delete");
    const req = new Request(url, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: `pingo_session=${TOKEN_A}` },
      body: JSON.stringify({ confirm: "DELETE" }),
    });
    await handleAccount(req, env, url).catch(() => null);

    const players = (sql.prepare("SELECT players_json FROM saved_games WHERE id = 'game-1'").get() as { players_json: string }).players_json;
    expect(players).toContain('"userId":"user-a"');
    expect((sql.prepare("SELECT COUNT(*) AS n FROM users WHERE id = 'user-a'").get() as { n: number }).n).toBe(1);
    expect(roomCalls).toBe(0);
  });
});
