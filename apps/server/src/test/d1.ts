// Test helper: a D1-like database backed by real SQLite (node:sqlite) with the real migrations applied.
// Only for tests. Lets tests check SQL, indexes and query plans, not just statement text (PERF-005, 009, 010, 011).
import { createRequire } from "node:module";
// node:sqlite is loaded through require: vite 5 cannot resolve the node: builtin as an import.
type SqliteModule = typeof import("node:sqlite");
const { DatabaseSync } = createRequire(__filename)("node:sqlite") as SqliteModule;
type Sqlite = InstanceType<SqliteModule["DatabaseSync"]>;
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

type Bindable = string | number | null;

// throughFile: apply migrations up to and including this file name (for testing backfills on older data).
export function migratedDb(throughFile?: string): { raw: Sqlite; DB: D1Database } {
  const raw: Sqlite = new DatabaseSync(":memory:");
  const dir = join(__dirname, "..", "..", "migrations");
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) {
    if (throughFile && f > throughFile) break;
    raw.exec(readFileSync(join(dir, f), "utf8"));
  }
  const prepare = (sql: string) => {
    let params: Bindable[] = [];
    const stmt = {
      bind(...a: Bindable[]) { params = a; return stmt; },
      async first<T>(): Promise<T | null> {
        return (raw.prepare(sql).get(...params) as T | undefined) ?? null;
      },
      async all<T>() {
        return { results: raw.prepare(sql).all(...params) as T[], success: true };
      },
      async run() {
        raw.prepare(sql).run(...params);
        return { success: true, results: [] };
      },
      _sql: sql,
      _params: () => params,
    };
    return stmt;
  };
  const DB = {
    prepare,
    async batch(stmts: { run: () => Promise<unknown> }[]) {
      raw.exec("BEGIN");
      try { const out = []; for (const s of stmts) out.push(await s.run()); raw.exec("COMMIT"); return out; }
      catch (e) { raw.exec("ROLLBACK"); throw e; }
    },
    async exec(sql: string) { raw.exec(sql); },
  };
  return { raw, DB: DB as unknown as D1Database };
}
