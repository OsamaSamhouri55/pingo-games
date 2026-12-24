import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PBKDF2_ITERATIONS, hashPassword, verifyPassword } from "../auth";
import { handleAccount } from "../accounts";
import { fakeLimiter } from "./limiter-fake";

// SEC-014: each account stores the iteration count its hash was made with. A sign-in checks the hash at that count and,
// when the count is below the current target, replaces the hash with one at the target.
const SALT = "ab".repeat(16);
const BASE = "https://pingoapp.me";

// One user row. The sign-in lookup returns it; UPDATE statements are recorded so a test can see a rehash.
function userDb(row: Record<string, unknown> | null) {
  const updates: unknown[][] = [];
  const db = {
    prepare(sql: string) {
      let args: unknown[] = [];
      const s = {
        bind(...a: unknown[]) { args = a; return s; },
        async first() {
          return sql.includes("password_iterations AS iterations") && sql.includes("FROM users WHERE username") ? row : null;
        },
        async all() { return { results: [] }; },
        async run() {
          if (sql.startsWith("UPDATE users SET password_hash")) updates.push(args);
          return { success: true, results: [] };
        },
      };
      return s;
    },
    async batch() { return []; },
  };
  return { db, updates };
}

function signIn(db: unknown, username: string, password: string) {
  const env = { DB: db as D1Database, LIMITER: fakeLimiter().LIMITER };
  const url = new URL("/api/auth/login", BASE);
  const req = new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.9" },
    body: JSON.stringify({ username, password }),
  });
  return handleAccount(req, env as never, url);
}

describe("password hashes record their iteration count (SEC-014)", () => {
  it("a new hash uses the current target and records it", async () => {
    const h = await hashPassword("secret123");
    expect(h.iterations).toBe(PBKDF2_ITERATIONS);
  });

  it("a hash verifies only at the count it was made with", async () => {
    const old = await hashPassword("secret123", SALT, 1000);
    expect(await verifyPassword("secret123", old.hash, SALT, 1000)).toBe(true);
    expect(await verifyPassword("secret123", old.hash, SALT, PBKDF2_ITERATIONS)).toBe(false);
  });

  it("the migration gives existing accounts the 50,000 default", () => {
    const sql = readFileSync(new URL("../../migrations/0016_password_iterations.sql", import.meta.url), "utf8");
    expect(sql).toMatch(/ALTER TABLE users ADD COLUMN password_iterations INTEGER NOT NULL DEFAULT 50000;/);
  });
});

describe("sign-in replaces a lower-count hash with the current count (SEC-014)", () => {
  it("an account at a lower count signs in and is rehashed at the target", async () => {
    const old = await hashPassword("secret123", SALT, 1000);
    const { db, updates } = userDb({ id: "u1", username: "ali_01", displayName: "Ali", hash: old.hash, salt: SALT, iterations: 1000 });
    const res = await signIn(db, "ali_01", "secret123");
    expect(res?.status).toBe(200);
    expect(updates).toHaveLength(1);
    const [newHash, newSalt, newIterations, id] = updates[0] as [string, string, number, string];
    expect(newIterations).toBe(PBKDF2_ITERATIONS);
    expect(id).toBe("u1");
    expect(await verifyPassword("secret123", newHash, newSalt, newIterations)).toBe(true);
  });

  it("an account already at the target is not rewritten", async () => {
    const current = await hashPassword("secret123", SALT);
    const { db, updates } = userDb({ id: "u2", username: "bob_22", displayName: "Bob", hash: current.hash, salt: SALT, iterations: PBKDF2_ITERATIONS });
    const res = await signIn(db, "bob_22", "secret123");
    expect(res?.status).toBe(200);
    expect(updates).toHaveLength(0);
  });

  it("a wrong password is refused and the hash is not rewritten", async () => {
    const old = await hashPassword("secret123", SALT, 1000);
    const { db, updates } = userDb({ id: "u3", username: "cara_3", displayName: "Cara", hash: old.hash, salt: SALT, iterations: 1000 });
    const res = await signIn(db, "cara_3", "wrong12345");
    expect(res?.status).toBe(401);
    expect(updates).toHaveLength(0);
  });
});
