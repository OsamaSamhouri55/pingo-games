import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { handleAccount } from "./accounts";
import { migratedDb } from "./test/d1";

// PERF-005: history reads only the caller's saved games, through a join table with an index (not a LIKE scan of
// every saved game). The join table is kept in step with players_json by finishing a game, removing a game from
// history and deleting an account.
const url = (p: string) => new URL(`https://pingoapp.me${p}`);
async function register(env: { DB: D1Database }, username: string): Promise<{ id: string; cookie: string }> {
  const res = await handleAccount(
    new Request("https://pingoapp.me/api/auth/register", {
      method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "10.2.0.1" },
      body: JSON.stringify({ username, password: "secret123" }),
    }), env as never, url("/api/auth/register"));
  const body = (await res!.json()) as { id: string };
  return { id: body.id, cookie: res!.headers.get("set-cookie")!.split(";")[0] };
}
const get = (env: { DB: D1Database }, cookie: string) =>
  handleAccount(new Request("https://pingoapp.me/api/account/games", { headers: { cookie } }), env as never, url("/api/account/games"));

function addGame(raw: ReturnType<typeof migratedDb>["raw"], id: string, endedAt: number, players: { name: string; userId: string | null }[]) {
  raw.prepare("INSERT INTO saved_games (id, game, room_code, players_json, ended_at, standings_json) VALUES (?, 'drawing', 'ABCD', ?, ?, NULL)")
    .run(id, JSON.stringify(players), endedAt);
  for (const p of players) if (p.userId) raw.prepare("INSERT INTO saved_game_players (user_id, game_id, ended_at) VALUES (?, ?, ?)").run(p.userId, id, endedAt);
}

describe("saved games history (PERF-005)", () => {
  it("lists only the caller's games, newest first, at most ten", async () => {
    const { raw, DB } = migratedDb();
    const env = { DB };
    const me = await register(env, "dina");
    const other = await register(env, "omar");
    for (let i = 0; i < 12; i++) addGame(raw, `mine-${i}`, 1000 + i, [{ name: "Dina", userId: me.id }]);
    for (let i = 0; i < 5; i++) addGame(raw, `theirs-${i}`, 5000 + i, [{ name: "Omar", userId: other.id }]);
    const res = await get(env, me.cookie);
    const rows = (await res!.json()) as { id: string }[];
    expect(rows).toHaveLength(10);
    expect(rows.every((r) => r.id.startsWith("mine-"))).toBe(true);
    expect(rows[0].id).toBe("mine-11");
  });

  it("does not scan saved_games for the history query", () => {
    const { raw } = migratedDb();
    const sql = "SELECT s.id, s.game, s.ended_at AS endedAt, s.standings_json AS standings FROM saved_game_players m JOIN saved_games s ON s.id = m.game_id WHERE m.user_id = ? ORDER BY m.ended_at DESC LIMIT 10";
    const plan = (raw.prepare(`EXPLAIN QUERY PLAN ${sql}`).all("u") as { detail: string }[]).map((p) => p.detail).join(" | ");
    expect(plan).not.toMatch(/SCAN saved_games/);
    expect(plan).toMatch(/saved_game_players/);
  });

  it("removing a game from my history unlinks only my join row", async () => {
    const { raw, DB } = migratedDb();
    const env = { DB };
    const me = await register(env, "dina");
    const other = await register(env, "omar");
    addGame(raw, "shared", 100, [{ name: "Dina", userId: me.id }, { name: "Omar", userId: other.id }]);
    const res = await handleAccount(new Request("https://pingoapp.me/api/account/games/remove", {
      method: "POST", headers: { "content-type": "application/json", cookie: me.cookie }, body: JSON.stringify({ id: "shared" }),
    }), env as never, url("/api/account/games/remove"));
    expect(res!.status).toBe(200);
    const left = raw.prepare("SELECT user_id FROM saved_game_players WHERE game_id = 'shared'").all() as { user_id: string }[];
    expect(left.map((r) => r.user_id)).toEqual([other.id]);
  });

  it("deleting my account removes my join rows and keeps the other players' history", async () => {
    const { raw, DB } = migratedDb();
    const env = { DB };
    const me = await register(env, "dina");
    const other = await register(env, "omar");
    addGame(raw, "shared", 100, [{ name: "Dina", userId: me.id }, { name: "Omar", userId: other.id }]);
    const res = await handleAccount(new Request("https://pingoapp.me/api/account/delete", {
      method: "POST", headers: { "content-type": "application/json", cookie: me.cookie }, body: JSON.stringify({ confirm: "DELETE" }),
    }), env as never, url("/api/account/delete"));
    expect(res!.status).toBe(200);
    const left = raw.prepare("SELECT user_id FROM saved_game_players WHERE game_id = 'shared'").all() as { user_id: string }[];
    expect(left.map((r) => r.user_id)).toEqual([other.id]);
    expect((raw.prepare("SELECT players_json AS p FROM saved_games WHERE id = 'shared'").get() as { p: string }).p).toContain("Dina");
  });

  it("the migration backfills join rows from existing players_json", () => {
    const { raw } = migratedDb("0006_login_attempts_window.sql");
    raw.prepare("INSERT INTO users (id, display_name) VALUES ('u1', 'Dina')").run();
    raw.prepare("INSERT INTO saved_games (id, game, room_code, players_json, ended_at) VALUES ('g1', 'drawing', 'ABCD', ?, 500)")
      .run(JSON.stringify([{ name: "Dina", userId: "u1" }, { name: "Ghost", userId: "gone" }, { name: "Guest", userId: null }]));
    raw.exec(readFileSync(join(__dirname, "..", "migrations", "0007_saved_game_players.sql"), "utf8"));
    const rows = raw.prepare("SELECT user_id, game_id, ended_at FROM saved_game_players").all() as { user_id: string; game_id: string; ended_at: number }[];
    expect(rows).toEqual([{ user_id: "u1", game_id: "g1", ended_at: 500 }]);
  });
});
