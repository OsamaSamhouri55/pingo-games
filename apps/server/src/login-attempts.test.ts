import { describe, expect, it } from "vitest";
import { handleAccount } from "./accounts";
import { migratedDb } from "./test/d1";

// PERF-010: login_attempts rows must not grow without bound. Stale windows are pruned on each failed sign-in,
// and the lockout still works.
const WINDOW_MS = 15 * 60 * 1000;
const login = (env: { DB: D1Database }, username: string, ip = "10.0.0.9") =>
  handleAccount(
    new Request("https://pingoapp.me/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": ip },
      body: JSON.stringify({ username, password: "wrong-password" }),
    }),
    env as never,
    new URL("https://pingoapp.me/api/auth/login"),
  );

describe("login attempts (PERF-010)", () => {
  it("prunes stale windows on a failed sign-in", async () => {
    const { raw, DB } = migratedDb();
    const old = Date.now() - 2 * WINDOW_MS;
    const ins = raw.prepare("INSERT INTO login_attempts (key, fails, window_start) VALUES (?, 1, ?)");
    for (let i = 0; i < 100; i++) ins.run(`u:ghost${i}`, old);

    await login(({ DB }), "nobody");

    const stale = raw.prepare("SELECT COUNT(*) AS n FROM login_attempts WHERE window_start < ?").get(Date.now() - WINDOW_MS) as { n: number };
    expect(stale.n).toBe(0);
  });

  it("still locks a username after five failures in the window", async () => {
    const { DB } = migratedDb();
    for (let i = 0; i < 5; i++) await login({ DB }, "target", `10.1.0.${i}`);
    const sixth = await login({ DB }, "target", "10.1.0.99");
    expect(sixth?.status).toBe(429);
  });

  it("has an index on window_start for the prune", () => {
    const { raw } = migratedDb();
    const plan = raw.prepare("EXPLAIN QUERY PLAN DELETE FROM login_attempts WHERE window_start < ?").all(1) as { detail: string }[];
    expect(plan.map((p) => p.detail).join(" | ")).toMatch(/SEARCH login_attempts USING (COVERING )?INDEX/);
  });
});
