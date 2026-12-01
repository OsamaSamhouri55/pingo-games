// ARCH-013: expired sessions and stale failed-sign-in rows are removed when someone signs in, a few at a time.
import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { d1, openDb, type Db } from "./sqlite-d1";
import { handleAccount } from "../accounts";

const MIG = fileURLToPath(new URL("../../migrations", import.meta.url));
const migrate = (name: string) => readFileSync(join(MIG, name), "utf8");

let db: Db;
let env: { DB: D1Database };
const now = Math.floor(Date.now() / 1000);
beforeEach(() => {
  db = openDb(["0001_init.sql", "0002_accounts.sql", "0003_login_attempts.sql", "0004_saved_standings.sql", "0006_room_members.sql",
    "0007_saved_game_players.sql", "0008_seen_games.sql", "0009_drop_unused_tables.sql", "0010_username_nocase.sql"]);
  db.exec(migrate("0011_session_prune_index.sql"));
  db.exec(`INSERT INTO users (id, username, display_name) VALUES ('u1', 'ali_01', 'Ali')`);
  db.exec(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ('old', 'u1', ${now - 60}), ('live', 'u1', ${now + 3600})`);
  const ms = Date.now();
  db.exec(`INSERT INTO login_attempts (key, fails, window_start) VALUES ('u:stale', 3, ${ms - 16 * 60 * 1000}), ('u:recent', 2, ${ms - 60 * 1000})`);
  env = { DB: d1(db) };
});

describe("pruning on sign-in (ARCH-013)", () => {
  it("the sessions table has an index on user_id", () => {
    const idx = db.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'sessions_by_user'").get();
    expect(idx).toEqual({ name: "sessions_by_user" });
  });

  it("a sign-in removes expired sessions and stale failed-sign-in rows, and keeps live ones", async () => {
    await handleAccount(new Request("https://pingoapp.me/api/auth/register", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "198.51.100.9" }, body: JSON.stringify({ username: "bo_02", password: "secret123" }) }),
      env, new URL("https://pingoapp.me/api/auth/register"));
    const tokens = (db.prepare("SELECT token_hash AS t FROM sessions ORDER BY t").all() as { t: string }[]).map((r) => r.t);
    expect(tokens).not.toContain("old");
    expect(tokens).toContain("live");
    const keys = (db.prepare("SELECT key FROM login_attempts ORDER BY key").all() as { key: string }[]).map((r) => r.key);
    expect(keys).not.toContain("u:stale");
    expect(keys).toContain("u:recent");
  });
});
