// SEC-003: parallel guesses share one counter, so at most 5 reach the password check.
// OPS-018: a failed sign-in writes nothing to D1; the counter lives in the LIMITER Durable Object.
import { describe, expect, it } from "vitest";
import { handleAccount } from "../accounts";
import { fakeLimiter } from "./limiter-fake";

// A D1 double that has no accounts and counts every write.
function d1Fake() {
  let writes = 0;
  const db = {
    prepare: (_sql: string) => {
      const stmt = {
        bind: () => stmt,
        async first() { return null; },
        async all() { return { results: [] }; },
        async run() { writes++; return {}; },
      };
      return stmt;
    },
    batch: async () => { writes++; return []; },
  };
  return { db, writes: () => writes };
}

const login = (env: object, ip: string, username: string) =>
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
    const res = await login({ DB: d1Fake().db, LIMITER: fakeLimiter().LIMITER }, "198.51.100.1", "victim_user");
    expect(res!.status).toBe(401);
  });

  it("SEC-003: 10 parallel guesses are not stopped at the 5-try limit", async () => {
    const env = { DB: d1Fake().db, LIMITER: fakeLimiter().LIMITER };
    const results = await Promise.all(Array.from({ length: 10 }, () => login(env, "198.51.100.3", "race_user")));
    const statuses = results.map((r) => r!.status);
    expect(statuses.filter((s) => s === 401).length).toBeLessThanOrEqual(5);
    expect(statuses.filter((s) => s === 429).length).toBeGreaterThan(0);
  });

  it("OPS-018: failed sign-ins write nothing to D1", async () => {
    const d1 = d1Fake();
    const env = { DB: d1.db, LIMITER: fakeLimiter().LIMITER };
    for (let i = 0; i < 8; i++) await login(env, "198.51.100.9", "quiet_user");
    expect(d1.writes()).toBe(0);
  });
});
