// BIZ-011 / OPS-016: account history pages of 10, newest first, and the next page is reached with `before`.
import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { handleAccount } from "../accounts";
import { hashToken } from "../auth";
import { d1, openDb } from "./sqlite-d1";

const MIGRATIONS = readdirSync(new URL("../../migrations", import.meta.url)).filter((f) => f.endsWith(".sql")).sort();
const TOKEN = "ab".repeat(32);

async function seeded(games: number) {
  const db = openDb(MIGRATIONS);
  db.prepare("INSERT INTO users (id, username, display_name) VALUES ('u1', 'alice', 'Alice')").run();
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, 'u1', 4102444800)").run(await hashToken(TOKEN));
  for (let i = 0; i < games; i++) {
    const id = `g${String(i).padStart(2, "0")}`;
    db.prepare("INSERT INTO saved_games (id, game, room_code, players_json, ended_at) VALUES (?, 'dakheel', 'ABCD', '[]', ?)").run(id, 1000 + i);
    db.prepare("INSERT INTO saved_game_players (saved_game_id, seat, name, user_id) VALUES (?, 0, 'Alice', 'u1')").run(id);
  }
  return d1(db);
}

async function page(DB: ReturnType<typeof d1>, query = "") {
  const url = new URL(`https://pingo.test/api/account/games${query}`);
  const res = await handleAccount(new Request(url, { headers: { cookie: `pingo_session=${TOKEN}` } }), { DB } as never, url);
  if (!res) throw new Error("no response");
  return (await res.json()) as { id: string; endedAt: number }[];
}

describe("account history paging (BIZ-011, OPS-016)", () => {
  it("the first page is the newest 10 games", async () => {
    const DB = await seeded(12);
    const first = await page(DB);
    expect(first).toHaveLength(10);
    expect(first[0].endedAt).toBe(1011);
    expect(first[9].endedAt).toBe(1002);
  });

  it("before= the last endedAt returns the older games, with no repeats", async () => {
    const DB = await seeded(12);
    const first = await page(DB);
    const second = await page(DB, `?before=${first[first.length - 1].endedAt}`);
    expect(second.map((g) => g.endedAt)).toEqual([1001, 1000]);
  });

  it("a short history returns everything on the first page", async () => {
    const DB = await seeded(3);
    expect((await page(DB)).map((g) => g.endedAt)).toEqual([1002, 1001, 1000]);
  });
});
