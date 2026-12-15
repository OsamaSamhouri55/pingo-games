/// <reference types="node" />
// ARCH-008: seen history is one row per player per game (not one row per key), written in one atomic statement.
import { readFileSync } from "node:fs";
import { fakeLimiter } from "./limiter-fake";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { d1, openDb, type Db } from "./sqlite-d1";
import { loadSeen, recordSeen } from "../seen";
import { handleAccount } from "../accounts";
import { hashToken, sessionCookie } from "../auth";

const BEFORE = ["0001_init.sql", "0002_accounts.sql", "0003_login_attempts.sql", "0004_saved_standings.sql", "0006_room_members.sql", "0007_saved_game_players.sql"];
const TOKEN = "b".repeat(64);
let db: Db;

beforeEach(async () => {
  db = openDb(BEFORE);
  db.exec(`INSERT INTO users (id, username, display_name, password_hash, password_salt) VALUES ('u1', 'ali_01', 'Ali', 'h', 's'), ('u2', 'bo_01', 'Bo', 'h', 's')`);
  // The old table: one row per (user, key), written before this change.
  db.exec(`INSERT INTO seen_questions (user_id, question_id) VALUES ('u1', 'sj-1'), ('u1', 'sj-2'), ('u2', 'fr-9')`);
  db.exec(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ('${await hashToken(TOKEN)}', 'u1', ${Math.floor(Date.now() / 1000) + 3600})`);
  db.exec(readMigration("0008_seen_games.sql"));
  // ARCH-036: migration 0015 drops the foreign key on seen_questions, so the fixture matches the migrated database.
  db.exec(readMigration("0015_seen_questions_no_fk.sql"));
});

const readMigration = (name: string) => readFileSync(join(fileURLToPath(new URL("../../migrations", import.meta.url)), name), "utf8");

describe("seen history per player and game (ARCH-008)", () => {
  it("the migration puts each player's old history into one row under 'legacy'", () => {
    const rows = db.prepare("SELECT user_id, game, keys_json FROM seen_games ORDER BY user_id").all() as { user_id: string; game: string; keys_json: string }[];
    expect(rows.map((r) => [r.user_id, r.game, JSON.parse(r.keys_json).sort()])).toEqual([
      ["u1", "legacy", ["sj-1", "sj-2"]],
      ["u2", "legacy", ["fr-9"]],
    ]);
  });

  it("recording a game adds its keys to each player's row, and keeps the old ones", async () => {
    await recordSeen(d1(db), ["u1", "u2"], "seenJeem", ["sj-2", "sj-3"]);
    const seen = await loadSeen(d1(db), ["u1", "u2"]);
    expect([...seen].sort()).toEqual(["fr-9", "sj-1", "sj-2", "sj-3"]);
    const rows = db.prepare("SELECT COUNT(*) AS n FROM seen_games WHERE user_id = 'u1'").get() as { n: number };
    expect(rows.n).toBe(2); // legacy and seenJeem: one row each, not one per key
  });

  it("a game recorded twice adds nothing twice", async () => {
    await recordSeen(d1(db), ["u1"], "seenJeem", ["sj-3"]);
    await recordSeen(d1(db), ["u1"], "seenJeem", ["sj-3"]);
    const row = db.prepare("SELECT keys_json FROM seen_games WHERE user_id = 'u1' AND game = 'seenJeem'").get() as { keys_json: string };
    expect(JSON.parse(row.keys_json)).toEqual(["sj-3"]);
  });

  it("deleting my account removes my seen rows", async () => {
    const res = await handleAccount(new Request("https://pingoapp.me/api/account/delete", { method: "POST", headers: { "content-type": "application/json", cookie: sessionCookie(TOKEN) }, body: JSON.stringify({ confirm: "DELETE" }) }),
      { DB: d1(db), LIMITER: fakeLimiter().LIMITER }, new URL("https://pingoapp.me/api/account/delete"));
    expect(res!.status).toBe(200);
    expect(db.prepare("SELECT COUNT(*) AS n FROM seen_games WHERE user_id = 'u1'").get()).toEqual({ n: 0 });
  });
});
