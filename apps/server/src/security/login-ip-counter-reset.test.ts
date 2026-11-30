// SEC-015: a successful sign-in clears only the username's failure counter, never the per-IP counter.
// Otherwise an attacker with one account of their own can sign in between guesses and reset the per-IP limit that
// stops password spraying across many usernames from one address.
import { describe, expect, it } from "vitest";
import { handleAccount } from "../accounts";
import { hashPassword } from "../auth";

const WINDOW = 15 * 60 * 1000;

async function fakeDb() {
  const attempts = new Map<string, { fails: number; start: number }>();
  const own = await hashPassword("OwnAccount1");
  const users: Record<string, { id: string; username: string; displayName: string; hash: string; salt: string }> = {
    attacker_own: { id: "u-own", username: "attacker_own", displayName: "Own", hash: own.hash, salt: own.salt },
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
            const c = attempts.get(key);
            const next = !c || now - c.start >= WINDOW ? { fails: 1, start: now } : { fails: c.fails + 1, start: c.start };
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
  return { db, attempts };
}

const go = (env: { DB: unknown }, ip: string, u: string, p: string) =>
  handleAccount(
    new Request("https://pingoapp.me/api/auth/login", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": ip }, body: JSON.stringify({ username: u, password: p }) }),
    env as never,
    new URL("https://pingoapp.me/api/auth/login"),
  );

describe("per-IP limit", () => {
  it("control: five failures from one IP across usernames lock that IP", async () => {
    const { db } = await fakeDb();
    const env = { DB: db };
    for (let i = 0; i < 5; i++) await go(env, "192.0.2.7", `victim${i}`, "wrong-pass-1");
    const r = await go(env, "192.0.2.7", "victim9", "wrong-pass-1");
    expect(r!.status).toBe(429);
  });

  it("a successful sign-in from the same IP must not reset the IP failure counter", async () => {
    const { db } = await fakeDb();
    const env = { DB: db };
    // 8 wrong guesses across 8 usernames from one IP, with one successful sign-in of the attacker's own account in between
    for (let i = 0; i < 4; i++) await go(env, "192.0.2.8", `victim${i}`, "wrong-pass-1");
    const own = await go(env, "192.0.2.8", "attacker_own", "OwnAccount1");
    expect(own!.status).toBe(200);
    for (let i = 4; i < 8; i++) await go(env, "192.0.2.8", `victim${i}`, "wrong-pass-1");
    const after = await go(env, "192.0.2.8", "victim9", "wrong-pass-1");
    expect(after!.status).toBe(429);
  });
});
