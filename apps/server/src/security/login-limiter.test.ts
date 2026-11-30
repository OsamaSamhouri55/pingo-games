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
          if (sql.includes("RETURNING fails")) {
            const [key, now, windowMs] = [args[0] as string, args[1] as number, args[3] as number];
            const cur = attempts.get(key);
            if (!cur || now - cur.start >= windowMs) attempts.set(key, { fails: 1, start: now });
            else cur.fails += 1;
            return { fails: attempts.get(key)!.fails } as T;
          }
          return null;
        },
        async run() {
          if (sql.startsWith("UPDATE login_attempts")) {
            const cur = attempts.get(args[0] as string);
            if (cur && cur.fails > 0) cur.fails -= 1;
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
    // At most 5 guesses may reach the password check (answered 401); the rest must be refused with 429.
    expect(statuses.filter((s) => s === 401).length).toBeLessThanOrEqual(5);
  });
});
