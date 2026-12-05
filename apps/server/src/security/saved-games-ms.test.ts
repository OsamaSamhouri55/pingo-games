/// <reference types="node" />
// ARCH-011: migration 0012 rebuilds saved_games so ended_at defaults to milliseconds (the unit the app writes, ADR 0002).
// Runs the real migrations on SQLite with foreign keys on: existing rows and their player rows must survive the rebuild,
// and a row inserted without ended_at must get a millisecond timestamp.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { openDb } from "./sqlite-d1";

const MIGRATIONS = fileURLToPath(new URL("../../migrations", import.meta.url));
const BEFORE = [
  "0001_init.sql", "0002_accounts.sql", "0003_login_attempts.sql", "0004_saved_standings.sql", "0006_room_members.sql",
  "0007_saved_game_players.sql", "0008_seen_games.sql", "0009_drop_unused_tables.sql", "0010_username_nocase.sql",
  "0011_session_prune_index.sql",
];
const REBUILD = "0012_saved_games_ms.sql";

describe("saved_games.ended_at is milliseconds (ARCH-011)", () => {
  it("the rebuild keeps rows and player links, and a new row defaults to milliseconds", () => {
    const db = openDb(BEFORE);
    db.exec("INSERT INTO users (id, display_name) VALUES ('u1', 'Ali')");
    db.exec("INSERT INTO saved_games (id, game, room_code, players_json, ended_at, standings_json) VALUES ('g1', 'mafia', 'ABCD', '[]', 1700000000000, '[]')");
    db.exec("INSERT INTO saved_game_players (saved_game_id, seat, name, user_id) VALUES ('g1', 0, 'Ali', 'u1')");

    db.exec(readFileSync(join(MIGRATIONS, REBUILD), "utf8"));

    const kept = db.prepare("SELECT ended_at, standings_json FROM saved_games WHERE id = 'g1'").get() as { ended_at: number; standings_json: string };
    expect(kept).toEqual({ ended_at: 1700000000000, standings_json: "[]" });
    const link = db.prepare("SELECT name FROM saved_game_players WHERE saved_game_id = 'g1'").get() as { name: string };
    expect(link.name).toBe("Ali");
    expect(db.prepare("PRAGMA foreign_key_check").all()).toEqual([]);

    db.exec("INSERT INTO saved_games (id, game, room_code, players_json) VALUES ('g2', 'mafia', 'WXYZ', '[]')");
    const fresh = db.prepare("SELECT ended_at FROM saved_games WHERE id = 'g2'").get() as { ended_at: number };
    expect(fresh.ended_at).toBeGreaterThan(1_000_000_000_000); // milliseconds (the seconds value is about 1.7e9)
  });
});
