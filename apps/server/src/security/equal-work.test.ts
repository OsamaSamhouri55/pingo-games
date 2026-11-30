// SEC-005: an unknown username and a wrong password for a real account cost the same: one PBKDF2 each.
import { describe, expect, it, vi } from "vitest";
import { handleAccount } from "../accounts";
import { hashPassword } from "../auth";

async function fakeDb() {
  const real = await hashPassword("RealPass1");
  const users: Record<string, { id: string; username: string; displayName: string; hash: string; salt: string }> = {
    real_user: { id: "u-real", username: "real_user", displayName: "Real", hash: real.hash, salt: real.salt },
  };
  const db = {
    prepare(sql: string) {
      let args: unknown[] = [];
      const stmt = {
        bind(...a: unknown[]) { args = a; return stmt; },
        async first<T>(): Promise<T | null> {
          if (sql.startsWith("INSERT INTO login_attempts") && sql.includes("RETURNING")) return { fails: 1 } as T;
          if (sql.includes("FROM users")) return (users[String(args[0])] ?? null) as T | null;
          return null;
        },
        async run() { return {}; },
      };
      return stmt;
    },
  };
  return { db };
}

const login = (env: { DB: unknown }, username: string, ip: string) =>
  handleAccount(
    new Request("https://pingoapp.me/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": ip },
      body: JSON.stringify({ username, password: "not-the-password" }),
    }),
    env as never,
    new URL("https://pingoapp.me/api/auth/login"),
  );

describe("login work does not reveal usernames", () => {
  it("an unknown username and a wrong password on a real account each run one PBKDF2", async () => {
    const { db } = await fakeDb();
    await login({ DB: db }, "warmup_user", "198.51.100.30"); // computes the dummy credential once
    const spy = vi.spyOn(crypto.subtle, "deriveBits");
    try {
      const unknown = await login({ DB: db }, "no_such_user", "198.51.100.31");
      const unknownCalls = spy.mock.calls.length;
      spy.mockClear();
      const wrong = await login({ DB: db }, "real_user", "198.51.100.32");
      const wrongCalls = spy.mock.calls.length;
      expect(unknown!.status).toBe(401);
      expect(wrong!.status).toBe(401);
      expect(unknownCalls).toBe(1);
      expect(wrongCalls).toBe(1);
    } finally {
      spy.mockRestore();
    }
  });
});
