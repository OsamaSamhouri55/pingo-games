// PERF-018: deleting an account must fit the Workers free-tier limit of 50 subrequests (D1 queries count).
// Runs on a real SQLite database with the real migrations, so the SQL is checked too.
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { deleteAccount, type AccountEnv } from "../accounts";
import { d1, openDb } from "./sqlite-d1";

const GAMES = 30; // more than the free limit allows when each game costs two queries

function seeded() {
  const files = readdirSync(new URL("../../migrations", import.meta.url)).filter((f) => f.endsWith(".sql")).sort();
  const db = openDb(files);
  const raw = d1(db);
  const run = (sql: string, ...args: (string | number | null)[]) => raw.prepare(sql).bind(...args).run();
  run("INSERT INTO users (id, username, display_name) VALUES (?, ?, ?)", "u-del", null, "Del");
  run("INSERT INTO users (id, username, display_name) VALUES (?, ?, ?)", "o1", "other_1", "Other");
  for (let i = 0; i < GAMES; i++) {
    const id = `g${i}`;
    run("INSERT INTO saved_games (id, game, room_code, players_json) VALUES (?, ?, ?, ?)", id, "charades", "ABCD",
      JSON.stringify([{ name: "Del", userId: "u-del" }, { name: "Bo", userId: "o1" }]));
    run("INSERT INTO saved_game_players (saved_game_id, seat, name, user_id) VALUES (?, 0, 'Del', 'u-del')", id);
    run("INSERT INTO saved_game_players (saved_game_id, seat, name, user_id) VALUES (?, 1, 'Bo', 'o1')", id);
  }
  let queries = 0;
  const counted: D1Database = {
    prepare(sql: string) { queries++; return raw.prepare(sql); },
    // Each statement in a batch was prepared through prepare(), so it is already counted once.
    batch(stmts: D1PreparedStatement[]) { return raw.batch(stmts); },
  } as unknown as D1Database;
  return { raw, env: { DB: counted, LIMITER: {} as never } as AccountEnv, queries: () => queries };
}

describe("PERF-018: deleting an account with many finished games", () => {
  it("uses a handful of queries, not two per game", async () => {
    const { env, queries } = seeded();
    await deleteAccount(env, "u-del", null);
    expect(queries()).toBeLessThanOrEqual(10);
  });

  it("still removes the account and keeps the other players' names on the games", async () => {
    const { raw, env } = seeded();
    await deleteAccount(env, "u-del", null);
    expect(await raw.prepare("SELECT COUNT(*) AS n FROM users WHERE id = 'u-del'").first<{ n: number }>()).toEqual({ n: 0 });
    const rows = (await raw.prepare("SELECT players_json AS p FROM saved_games").all<{ p: string }>()).results;
    expect(rows).toHaveLength(GAMES);
    for (const r of rows) {
      const players = JSON.parse(r.p) as { name: string; userId: string | null }[];
      expect(players[0]).toEqual({ name: "Del", userId: null });
      expect(players[1]).toEqual({ name: "Bo", userId: "o1" });
    }
  });
});
