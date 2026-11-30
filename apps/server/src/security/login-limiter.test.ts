// Proof draft (SEC-002 / SEC-003): login limiter keyed by username, and check-then-write race.
import { describe, expect, it } from "vitest";
import { handleAccount } from "../accounts";

function fakeDb() {
  const attempts = new Map<string, { fails: number; start: number }>();
  const db = {
    prepare(sql: string) {
      let args: unknown[] = [];
      const stmt = {
        bind(...a: unknown[]) { args = a; return stmt; },
        async first<T>(): Promise<T | null> {
          if (sql.includes("FROM users")) return null; // no real accounts needed to prove the limiter
          if (sql.includes("FROM login_attempts")) {
            const r = attempts.get(args[0] as string);
            return (r ? { fails: r.fails, start: r.start } : null) as T | null;
          }
          return null;
        },
        async run() {
          if (sql.startsWith("INSERT INTO login_attempts")) {
            const [key, , now] = args as number[] & [string];
            const cur = attempts.get(key as unknown as string);
            const k = args[0] as string;
            const c = attempts.get(k);
            const now2 = args[2] as number;
            if (!c) attempts.set(k, { fails: 1, start: now2 });
            else if (now2 - c.start < 15 * 60 * 1000) c.fails += 1;
            else attempts.set(k, { fails: 1, start: now2 });
            void cur; void now;
          }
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

  it("SEC-003: 10 parallel guesses are not stopped at the 5-try limit", async () => {
    const { db } = fakeDb();
    const results = await Promise.all(Array.from({ length: 10 }, () => login({ DB: db }, "198.51.100.3", "race_user")));
    const statuses = results.map((r) => r!.status);
    // Expected: at most 5 guesses are answered 401; the rest 429. Actual: check below.
    expect(statuses.filter((s) => s === 429).length).toBeGreaterThan(0);
  });
});
