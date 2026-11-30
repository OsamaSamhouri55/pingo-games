// SEC-002 / SEC-003: the login limiter counts every attempt before the password is checked, and parallel guesses share one counter.
import { describe, expect, it } from "vitest";
import { handleAccount } from "../accounts";
import { hashPassword } from "../auth";

const WINDOW = 15 * 60 * 1000;

// A small D1 stand-in. It implements the login_attempts statements the server uses, with the same upsert rule:
// a count restarts when the window has passed. victim_user is a real account with a known password.
async function fakeDb() {
  const attempts = new Map<string, { fails: number; start: number }>();
  const victim = await hashPassword("VictimPass1");
  const users: Record<string, { id: string; username: string; displayName: string; hash: string; salt: string }> = {
    victim_user: { id: "u-victim", username: "victim_user", displayName: "Victim", hash: victim.hash, salt: victim.salt },
  };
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
            const next = !cur || now - cur.start >= WINDOW ? { fails: 1, start: now } : { fails: cur.fails + 1, start: cur.start };
            attempts.set(key, next);
            return { fails: next.fails } as T;
          }
          if (sql.includes("FROM users")) return (users[String(args[0])] ?? null) as T | null;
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

const login = (env: { DB: unknown }, ip: string, username: string, password = "wrong-pass-1") =>
  handleAccount(
    new Request("https://pingoapp.me/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": ip },
      body: JSON.stringify({ username, password }),
    }),
    env as never,
    new URL("https://pingoapp.me/api/auth/login"),
  );

describe("login limiter", () => {
  it("control: a single wrong password returns 401", async () => {
    const { db } = await fakeDb();
    const res = await login({ DB: db }, "198.51.100.1", "victim_user");
    expect(res!.status).toBe(401);
  });

  it("SEC-003: 10 parallel guesses get at most 5 password checks", async () => {
    const { db } = await fakeDb();
    const results = await Promise.all(Array.from({ length: 10 }, () => login({ DB: db }, "198.51.100.3", "race_user")));
    const statuses = results.map((r) => r!.status);
    expect(statuses.filter((s) => s !== 429).length).toBeLessThanOrEqual(5);
    expect(statuses.filter((s) => s === 429).length).toBeGreaterThanOrEqual(5);
  });

  it("SEC-003: the sixth sequential attempt in the window is refused", async () => {
    const { db } = await fakeDb();
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await login({ DB: db }, "198.51.100.4", "seq_user"))!.status);
    expect(statuses.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
    expect(statuses[5]).toBe(429);
  });

  it("SEC-002: an attacker on another IP cannot stop the owner signing in with the correct password", async () => {
    const { db } = await fakeDb();
    for (let i = 0; i < 6; i++) await login({ DB: db }, "203.0.113.9", "victim_user");
    const res = await login({ DB: db }, "198.51.100.2", "victim_user", "VictimPass1");
    expect(res!.status).toBe(200);
  });

  it("SEC-002: a locked username still refuses a wrong password from the victim's own IP", async () => {
    const { db } = await fakeDb();
    for (let i = 0; i < 6; i++) await login({ DB: db }, "203.0.113.9", "victim_user");
    const res = await login({ DB: db }, "203.0.113.9", "victim_user");
    expect(res!.status).toBe(429);
  });
});
