// SEC-002 / SEC-003: the login limiter counts every attempt before the password is checked, and parallel guesses share one counter.
import { describe, expect, it } from "vitest";
import { handleAccount } from "../accounts";

const WINDOW = 15 * 60 * 1000;

// A small D1 stand-in. It implements the two login_attempts statements the server uses, with the same upsert rule:
// a count restarts when the window has passed.
function fakeDb() {
  const attempts = new Map<string, { fails: number; start: number }>();
  const db = {
    prepare(sql: string) {
      let args: unknown[] = [];
      const stmt = {
        bind(...a: unknown[]) { args = a; return stmt; },
        async first<T>(): Promise<T | null> {
          if (sql.includes("FROM users")) return null; // no real accounts needed to prove the limiter
          if (sql.startsWith("INSERT INTO login_attempts") && sql.includes("RETURNING")) {
            const key = args[0] as string;
            const now = args[1] as number;
            const c = attempts.get(key);
            const next = !c || now - c.start >= WINDOW
              ? { fails: 1, start: now }
              : { fails: c.fails + 1, start: c.start };
            attempts.set(key, next);
            return { fails: next.fails } as T;
          }
          return null;
        },
        async run() {
          if (sql.startsWith("DELETE FROM login_attempts")) attempts.delete(args[0] as string);
          return {};
        },
      };
      return stmt;
    },
  };
  return { db };
}

const login = (env: { DB: unknown }, ip: string, username: string) =>
  handleAccount(
    new Request("https://pingoapp.me/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": ip },
      body: JSON.stringify({ username, password: "wrong-pass-1" }),
    }),
    env as never,
    new URL("https://pingoapp.me/api/auth/login"),
  );

describe("login limiter", () => {
  it("control: a single wrong password returns 401", async () => {
    const { db } = fakeDb();
    const res = await login({ DB: db }, "198.51.100.1", "victim_user");
    expect(res!.status).toBe(401);
  });

  it("SEC-003: 10 parallel guesses get at most 5 password checks", async () => {
    const { db } = fakeDb();
    const results = await Promise.all(Array.from({ length: 10 }, () => login({ DB: db }, "198.51.100.3", "race_user")));
    const statuses = results.map((r) => r!.status);
    expect(statuses.filter((s) => s !== 429).length).toBeLessThanOrEqual(5);
    expect(statuses.filter((s) => s === 429).length).toBeGreaterThanOrEqual(5);
  });

  it("SEC-003: the sixth sequential attempt in the window is refused", async () => {
    const { db } = fakeDb();
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await login({ DB: db }, "198.51.100.4", "seq_user"))!.status);
    expect(statuses.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
    expect(statuses[5]).toBe(429);
  });
});
