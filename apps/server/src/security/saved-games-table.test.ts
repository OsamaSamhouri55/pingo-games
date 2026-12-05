/// <reference types="node" />
// ARCH-006: a saved game's players live in saved_game_players (one row per seat), not only in players_json.
// Runs the real migrations on SQLite (node:sqlite) with foreign keys on, the same order production uses:
// migrate existing data, then the account and history routes run against the table.
import { createRequire } from "node:module";
import { fakeLimiter } from "./limiter-fake";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { handleAccount } from "../accounts";
import { hashToken, sessionCookie } from "../auth";

// node:sqlite is loaded with require, because vitest's module loader does not resolve the node: builtin.
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");
type DatabaseSync = import("node:sqlite").DatabaseSync;
const MIGRATIONS = fileURLToPath(new URL("../../migrations", import.meta.url));
const migration = (name: string) => readFileSync(join(MIGRATIONS, name), "utf8");

// A D1-shaped adapter over node:sqlite (only the calls the account routes make).
function d1(db: DatabaseSync): D1Database {
  return {
    prepare(sql: string) {
      let args: (string | number | null)[] = [];
      const stmt = {
        bind(...a: (string | number | null)[]) { args = a; return stmt; },
        async first<T>() { return (db.prepare(sql).get(...args) ?? null) as T | null; },
        async all<T>() { return { results: db.prepare(sql).all(...args) as T[] }; },
        async run() { db.prepare(sql).run(...args); return {}; },
      };
      return stmt;
    },
    async batch(stmts: { run: () => Promise<unknown> }[]) {
      db.exec("BEGIN");
      try { for (const s of stmts) await s.run(); db.exec("COMMIT"); } catch (e) { db.exec("ROLLBACK"); throw e; }
      return [];
    },
  } as unknown as D1Database;
}

const TOKEN = "a".repeat(64);
let db: DatabaseSync;
let env: { DB: D1Database; LIMITER: DurableObjectNamespace };

beforeEach(async () => {
  db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  // Existing data, written before this migration (the old Worker wrote players_json only).
  for (const f of ["0001_init.sql", "0002_accounts.sql", "0003_login_attempts.sql", "0004_saved_standings.sql", "0006_room_members.sql"]) db.exec(migration(f));
  db.exec(`INSERT INTO users (id, username, display_name, password_hash, password_salt) VALUES ('u1', 'ali_01', 'Ali', 'h', 's')`);
  db.exec(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ('${await hashToken(TOKEN)}', 'u1', ${Math.floor(Date.now() / 1000) + 3600})`);
  // g1: a valid game with a stale user id (ghost, no such user) and a guest.
  db.prepare(`INSERT INTO saved_games (id, game, room_code, players_json, ended_at) VALUES (?, ?, ?, ?, ?)`).run("g1", "charades", "ABCD",
    JSON.stringify([{ name: "Ali", userId: "u1" }, { name: "Bo", userId: "ghost" }, { name: "Cy", userId: null }]), 1000);
  // g2: invalid JSON from an old row. It must not stop the migration.
  db.prepare(`INSERT INTO saved_games (id, game, room_code, players_json, ended_at) VALUES (?, ?, ?, ?, ?)`).run("g2", "charades", "WXYZ", "not json", 900);
  db.exec(migration("0007_saved_game_players.sql"));
  db.exec(migration("0008_seen_games.sql"));
  env = { DB: d1(db), LIMITER: fakeLimiter().LIMITER };
});

const call = (path: string, init: { method?: string; body?: unknown; cookie?: string } = {}) =>
  handleAccount(new Request(`https://pingoapp.me${path}`, {
    method: init.method ?? (init.body !== undefined ? "POST" : "GET"),
    headers: { ...(init.body !== undefined ? { "content-type": "application/json" } : {}), ...(init.cookie ? { cookie: init.cookie } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  }), env, new URL(`https://pingoapp.me${path}`));

describe("saved game players (ARCH-006)", () => {
  it("the migration puts one row per seat, keeps only users that exist, and skips invalid JSON", () => {
    const rows = db.prepare("SELECT seat, name, user_id FROM saved_game_players WHERE saved_game_id = 'g1' ORDER BY seat").all();
    expect(rows).toEqual([
      { seat: 0, name: "Ali", user_id: "u1" },
      { seat: 1, name: "Bo", user_id: null },
      { seat: 2, name: "Cy", user_id: null },
    ]);
    expect(db.prepare("SELECT COUNT(*) AS n FROM saved_game_players WHERE saved_game_id = 'g2'").get()).toEqual({ n: 0 });
  });

  it("my history comes from the table", async () => {
    const res = await call("/api/account/games", { cookie: sessionCookie(TOKEN) });
    const games = (await res!.json()) as { id: string }[];
    expect(games.map((g) => g.id)).toEqual(["g1"]);
  });

  it("deleting my account clears my seats before the user row goes, and keeps the game", async () => {
    const res = await call("/api/account/delete", { method: "POST", body: { confirm: "DELETE" }, cookie: sessionCookie(TOKEN) });
    expect(res!.status).toBe(200);
    expect(db.prepare("SELECT user_id FROM saved_game_players WHERE saved_game_id = 'g1' AND seat = 0").get()).toEqual({ user_id: null });
    expect(db.prepare("SELECT COUNT(*) AS n FROM saved_games WHERE id = 'g1'").get()).toEqual({ n: 1 });
    const pj = JSON.parse((db.prepare("SELECT players_json AS p FROM saved_games WHERE id = 'g1'").get() as { p: string }).p);
    expect(pj[0].userId).toBeNull();
  });
});
