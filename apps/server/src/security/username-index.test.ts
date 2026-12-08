// PERF-009: the login lookup must use the case-insensitive unique index, not scan every user.
// Usernames stay unique without regard to case (migration 0010), so the lookup and the rule use the same index.
import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { openDb, type Db } from "./sqlite-d1";

// Every migration, in order, on SQLite.
const MIGRATIONS = readdirSync(new URL("../../migrations", import.meta.url)).filter((f) => f.endsWith(".sql")).sort();

function freshDb(): Db {
  return openDb(MIGRATIONS);
}

function insertUser(sql: Db, id: string, username: string) {
  sql.prepare("INSERT INTO users (id, username, display_name) VALUES (?, ?, ?)").run(id, username, username);
}

describe("username lookup uses the index (PERF-009)", () => {
  it("the sign-in query searches the case-insensitive index instead of scanning users", () => {
    const sql = freshDb();
    const plan = sql
      .prepare("EXPLAIN QUERY PLAN SELECT id FROM users WHERE username = ? COLLATE NOCASE")
      .all("someone")
      .map((r) => String((r as { detail: string }).detail))
      .join(" | ");
    expect(plan).toContain("users_username_nocase");
    expect(plan).not.toMatch(/SCAN users/);
  });

  it("usernames that differ only by case are one account", () => {
    const sql = freshDb();
    insertUser(sql, "u1", "Osama01");
    expect(() => insertUser(sql, "u2", "osama01")).toThrow(/UNIQUE/);
  });
});
