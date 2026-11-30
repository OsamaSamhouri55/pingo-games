import { describe, expect, it } from "vitest";
import { handleAccount } from "./accounts";

// A tiny stand-in for D1 that understands only the statements the login route runs.
function fakeDb() {
  const attempts = new Map<string, { fails: number; start: number }>();
  const db = {
    prepare(sql: string) {
      let args: unknown[] = [];
      const stmt = {
        bind(...a: unknown[]) { args = a; return stmt; },
        async first<T>(): Promise<T | null> {
          if (sql.startsWith("INSERT INTO login_attempts") && sql.includes("RETURNING")) {
            const key = args[0] as string;
            const now = args[1] as number;
            const cur = attempts.get(key);
            const next = !cur || now - cur.start >= 15 * 60 * 1000 ? { fails: 1, start: now } : { fails: cur.fails + 1, start: cur.start };
            attempts.set(key, next);
            return { fails: next.fails } as T;
          }
          if (sql.includes("FROM users")) return null;
          if (sql.includes("FROM login_attempts")) {
            const r = attempts.get(args[0] as string);
            return (r ? { fails: r.fails, start: r.start } : null) as T | null;
          }
          return null;
        },
        async run() {
          if (sql.startsWith("INSERT INTO login_attempts")) {
            const [key, , now] = args as [string, number, number, number, number, number, number];
            const cur = attempts.get(key);
            if (!cur) attempts.set(key, { fails: 1, start: now });
            else if (now - cur.start < 15 * 60 * 1000) cur.fails += 1;
            else attempts.set(key, { fails: 1, start: now });
          }
          if (sql.startsWith("DELETE FROM login_attempts")) attempts.delete(args[0] as string);
          return {};
        },
      };
      return stmt;
    },
  };
  return { db, attempts };
}

const login = (ip: string, username: string) =>
  handleAccount(
    new Request("https://pingoapp.me/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": ip },
      body: JSON.stringify({ username, password: "wrong-password-1" }),
    }),
    { DB: fakeDb().db as unknown as D1Database },
    new URL("https://pingoapp.me/api/auth/login"),
  );

describe("login rate limit", () => {
  it("refuses the sixth failed sign-in for the same username", async () => {
    const { db } = fakeDb();
    const env = { DB: db as unknown as D1Database };
    const url = new URL("https://pingoapp.me/api/auth/login");
    const attempt = (ip: string) =>
      handleAccount(new Request(url, { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": ip }, body: JSON.stringify({ username: "ali", password: "wrong-password-1" }) }), env, url);
    const codes: number[] = [];
    for (let i = 0; i < 6; i++) codes.push((await attempt(`10.0.0.${i}`))!.status);
    expect(codes).toEqual([401, 401, 401, 401, 401, 429]);
  });

  it("refuses sign-in from an IP that failed five times, even for another username", async () => {
    const { db } = fakeDb();
    const env = { DB: db as unknown as D1Database };
    const url = new URL("https://pingoapp.me/api/auth/login");
    const attempt = (username: string) =>
      handleAccount(new Request(url, { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.5" }, body: JSON.stringify({ username, password: "x" }) }), env, url);
    for (let i = 0; i < 5; i++) await attempt(`user${i}`);
    expect((await attempt("someone-new"))!.status).toBe(429);
  });

  it("does not lock out a normal number of failures", async () => {
    expect((await login("198.51.100.1", "bob"))!.status).toBe(401);
  });
});
