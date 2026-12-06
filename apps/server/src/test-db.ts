// Test helper: an in-memory SQLite database with every migration applied, behind the D1 calls the server makes
// (prepare, bind, first, all, run, batch). batch runs in one transaction, as D1 does. Tests only; never bundled.
import { DatabaseSync } from "node:sqlite";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export function createTestDb(): { DB: D1Database; sql: DatabaseSync } {
  const sql = new DatabaseSync(":memory:");
  sql.exec("PRAGMA foreign_keys = ON");
  const dir = join(dirname(fileURLToPath(import.meta.url)), "../migrations");
  for (const file of readdirSync(dir).filter((n) => n.endsWith(".sql")).sort()) {
    sql.exec(readFileSync(join(dir, file), "utf8"));
  }

  type Stmt = { sql: string; args: unknown[]; run(): unknown };
  const prepare = (text: string) => {
    let args: unknown[] = [];
    const stmt: Stmt & Record<string, unknown> = {
      sql: text,
      args,
      bind(...values: unknown[]) {
        args = values;
        stmt.args = values;
        return stmt;
      },
      async first<T>(): Promise<T | null> {
        return (sql.prepare(text).get(...(args as never[])) as T | undefined) ?? null;
      },
      async all<T>() {
        return { results: sql.prepare(text).all(...(args as never[])) as T[], success: true };
      },
      run() {
        sql.prepare(text).run(...(args as never[]));
        return { success: true };
      },
    };
    return stmt;
  };

  const DB = {
    prepare,
    async batch(statements: Stmt[]) {
      sql.exec("BEGIN");
      try {
        const out = statements.map((s) => {
          sql.prepare(s.sql).run(...(s.args as never[]));
          return { success: true };
        });
        sql.exec("COMMIT");
        return out;
      } catch (err) {
        sql.exec("ROLLBACK");
        throw err;
      }
    },
  } as unknown as D1Database;

  return { DB, sql };
}
