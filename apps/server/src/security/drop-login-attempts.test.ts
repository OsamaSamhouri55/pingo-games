// OPS-018: failed sign-in counters live in the LIMITER object now. Migration 0013 drops the unused D1 table.
import { describe, expect, it } from "vitest";
import { openDb } from "./sqlite-d1";

const ALL = ["0001_init.sql", "0002_accounts.sql", "0003_login_attempts.sql", "0004_saved_standings.sql", "0006_room_members.sql",
  "0007_saved_game_players.sql", "0008_seen_games.sql", "0009_drop_unused_tables.sql", "0010_username_nocase.sql",
  "0011_session_prune_index.sql", "0012_saved_games_ms.sql", "0013_drop_login_attempts.sql"];

describe("login_attempts is dropped (OPS-018)", () => {
  it("after every migration the table no longer exists", () => {
    const db = openDb(ALL);
    const row = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'login_attempts'").get();
    expect(row).toBeUndefined();
  });
});
