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

  // QA-007 and BIZ-003: a lock is per username and address, so one stranger's guesses from one Wi-Fi network do not lock
  // the real owner on another network, nor other people on the same network.
  it("a wrong-password run locks only that username from that address", async () => {
    const env = { DB: d1Fake().db, LIMITER: fakeLimiter().LIMITER };
    for (let i = 0; i < 6; i++) await login(env, "198.51.100.20", "victim_01");
    expect((await login(env, "198.51.100.20", "victim_01"))!.status).toBe(429);
    expect((await login(env, "203.0.113.5", "victim_01"))!.status).toBe(401);
    expect((await login(env, "198.51.100.20", "someone_else"))!.status).toBe(401);
  });

  // The owner unlock (BIZ-002) clears a username's lock from any address.
  it("the owner unlock lets a locked username try again from that address", async () => {
    const env = { DB: d1Fake().db, LIMITER: fakeLimiter().LIMITER, ADMIN_PIN: "owner-pin-2026" };
    for (let i = 0; i < 6; i++) await login(env, "198.51.100.21", "locked_01");
    expect((await login(env, "198.51.100.21", "locked_01"))!.status).toBe(429);
    const unlock = await handleAccount(
      new Request("https://pingoapp.me/api/admin/unlock", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "192.0.2.7" }, body: JSON.stringify({ username: "locked_01", pin: "owner-pin-2026" }) }),
      env as never, new URL("https://pingoapp.me/api/admin/unlock"));
    expect(unlock!.status).toBe(200);
    expect((await login(env, "198.51.100.21", "locked_01"))!.status).toBe(401);
  });

  // QA-007: a party on one network can sign up; the cap is 50 new accounts an hour per address.
  it("a party of 11 on one address can all sign up", async () => {
    const env = { DB: d1Fake().db, LIMITER: fakeLimiter().LIMITER };
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) {
      const res = await handleAccount(
        new Request("https://pingoapp.me/api/auth/register", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "198.51.100.30" }, body: JSON.stringify({ username: `party_${i}`, password: "secret123" }) }),
        env as never, new URL("https://pingoapp.me/api/auth/register"));
      statuses.push(res!.status);
    }
    expect(statuses.every((s) => s === 201)).toBe(true);
  });

  // The default cap (50) is what real players get; the browser suite raises it for its server only.
  it("the default sign-up cap is 50 an hour per address", async () => {
    const { SIGN_UP_PER_ADDRESS } = await import("../login-limiter");
    expect(SIGN_UP_PER_ADDRESS.max).toBe(50);
    expect(SIGN_UP_PER_ADDRESS.windowMs).toBe(60 * 60 * 1000);
  });

  it("the 51st sign-up from one address in an hour is refused", async () => {
    const env = { DB: d1Fake().db, LIMITER: fakeLimiter().LIMITER };
    let last = 0;
    for (let i = 0; i < 51; i++) {
      const res = await handleAccount(
        new Request("https://pingoapp.me/api/auth/register", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "198.51.100.31" }, body: JSON.stringify({ username: `flood_${i}`, password: "secret123" }) }),
        env as never, new URL("https://pingoapp.me/api/auth/register"));
      last = res!.status;
    }
    expect(last).toBe(429);
  });

  // QA-003: five wrong passwords from five other networks must not lock the owner out on a sixth network.
  it("five wrong passwords from five other networks do not lock the owner on a fresh network", async () => {
    const env = { DB: d1Fake().db, LIMITER: fakeLimiter().LIMITER };
    for (let i = 0; i < 5; i++) await login(env, `203.0.113.${40 + i}`, "frank_1");
    expect((await login(env, "198.51.100.50", "frank_1"))!.status).toBe(401);
  });
});
