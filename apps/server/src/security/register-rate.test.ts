// SEC-004: sign-ups are limited to 10 an hour per address.
import { describe, expect, it } from "vitest";
import { handleAccount } from "../accounts";

const HOUR = 60 * 60 * 1000;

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
            const next = !cur || now - cur.start >= HOUR ? { fails: 1, start: now } : { fails: cur.fails + 1, start: cur.start };
            attempts.set(key, next);
            return { fails: next.fails } as T;
          }
          return null; // no taken usernames
        },
        async run() { return {}; },
      };
      return stmt;
    },
  };
  return { db };
}

const register = (env: { DB: unknown }, ip: string, n: number) =>
  handleAccount(
    new Request("https://pingoapp.me/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": ip },
      body: JSON.stringify({ username: `reguser${n}`, password: "Password1", displayName: `R${n}` }),
    }),
    env as never,
    new URL("https://pingoapp.me/api/auth/register"),
  );

describe("sign-up rate limit", () => {
  it("the 11th sign-up from one address in an hour is refused", async () => {
    const { db } = fakeDb();
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) statuses.push((await register({ DB: db }, "198.51.100.20", i))!.status);
    expect(statuses.slice(0, 10).every((s) => s === 201)).toBe(true);
    expect(statuses[10]).toBe(429);
  });

  it("another address is not affected by the first address's limit", async () => {
    const { db } = fakeDb();
    for (let i = 0; i < 11; i++) await register({ DB: db }, "198.51.100.21", i);
    const res = await register({ DB: db }, "198.51.100.22", 99);
    expect(res!.status).toBe(201);
  });
});
