import { describe, expect, it } from "vitest";
import { handleAccount } from "./accounts";
import { migratedDb } from "./test/d1";

// PERF-011: expired sessions must not pile up, and deleting an account must use an index on sessions.user_id.
const register = (env: { DB: D1Database }, username: string) =>
  handleAccount(
    new Request("https://pingoapp.me/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "10.0.0.1" },
      body: JSON.stringify({ username, password: "secret123" }),
    }),
    env as never,
    new URL("https://pingoapp.me/api/auth/register"),
  );

describe("session cleanup (PERF-011)", () => {
  it("removes expired session rows when a new session starts", async () => {
    const { raw, DB } = migratedDb();
    const env = { DB };
    const first = await register(env, "alice");
    expect(first?.status).toBe(201);
    // an old session that expired long ago
    raw.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ('old', (SELECT id FROM users LIMIT 1), 1)").run();
    expect(raw.prepare("SELECT COUNT(*) AS n FROM sessions WHERE expires_at < ?").get(Math.floor(Date.now() / 1000))).toEqual({ n: 1 });

    await register(env, "bob"); // starts a new session, which should also clear expired ones
    const left = raw.prepare("SELECT COUNT(*) AS n FROM sessions WHERE expires_at < ?").get(Math.floor(Date.now() / 1000)) as { n: number };
    expect(left.n).toBe(0);
  });

  it("indexes sessions by user_id, so account deletion does not scan the table", () => {
    const { raw } = migratedDb();
    const plan = raw.prepare("EXPLAIN QUERY PLAN DELETE FROM sessions WHERE user_id = ?").all("x") as { detail: string }[];
    const text = plan.map((p) => p.detail).join(" | ");
    expect(text).not.toMatch(/SCAN sessions/);
    expect(text).toMatch(/SEARCH sessions USING (COVERING )?INDEX/);
  });
});
