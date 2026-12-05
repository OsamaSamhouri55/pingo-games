// BIZ-011 / OPS-016: history comes in pages of 10, newest first; `before` gets the next, older page.
import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import worker from "../index";
import { hashToken } from "../auth";
import { d1, openDb } from "./sqlite-d1";

const files = readdirSync(fileURLToPath(new URL("../../migrations", import.meta.url))).filter((f) => f.endsWith(".sql")).sort();

describe("saved-game history paging (BIZ-011, OPS-016)", () => {
  it("returns 10 newest games, then the older rest", async () => {
    const db = openDb(files);
    const token = "b".repeat(64);
    db.exec("INSERT INTO users (id, display_name) VALUES ('u1', 'Ali')");
    db.exec(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ('${await hashToken(token)}', 'u1', ${Math.floor(Date.now() / 1000) + 3600})`);
    for (let i = 1; i <= 12; i++) {
      db.exec(`INSERT INTO saved_games (id, game, room_code, players_json, ended_at, standings_json) VALUES ('g${i}', 'dakheel', 'ABCD', '[]', ${i}, NULL)`);
      db.exec(`INSERT INTO saved_game_players (saved_game_id, seat, name, user_id) VALUES ('g${i}', 0, 'Ali', 'u1')`);
    }
    const env = { DB: d1(db) } as never;
    const get = async (q: string) => (await (await worker.fetch(new Request(`https://pingoapp.me/api/account/games${q}`, { headers: { cookie: `pingo_session=${token}` } }), env)).json()) as { id: string; endedAt: number }[];
    const first = await get("");
    expect(first.length).toBe(10);
    expect(first[0].endedAt).toBe(12);
    const second = await get(`?before=${first[first.length - 1].endedAt}`);
    expect(second.map((g) => g.endedAt)).toEqual([2, 1]);
  });
});
