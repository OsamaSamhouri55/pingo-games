/// <reference types="node" />
// Test harness: the real migrations on SQLite (node:sqlite), behind a D1-shaped adapter. Foreign keys are on, as on D1.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// node:sqlite is loaded with require, because vitest's module loader does not resolve the node: builtin.
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");
export type Db = import("node:sqlite").DatabaseSync;
const MIGRATIONS = fileURLToPath(new URL("../../migrations", import.meta.url));

export function openDb(files: string[]): Db {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  for (const f of files) db.exec(readFileSync(join(MIGRATIONS, f), "utf8"));
  return db;
}

// A D1-shaped adapter over node:sqlite (only the calls the server makes).
export function d1(db: Db): D1Database {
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
