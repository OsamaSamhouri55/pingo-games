// Security regression tests: SEC-015 (a success must not reset the IP counter), SEC-004 (sign-up limit),
// SEC-005 (a missing user costs the same password work as a wrong password).
import { afterEach, describe, expect, it, vi } from "vitest";
import { handleAccount } from "../accounts";
import { hashPassword } from "../auth";

// In-memory stand-in for the statements the auth routes run. One synchronous step per call, like one D1 statement.
async function fakeDb(users: { username: string; password: string }[] = []) {
  const attempts = new Map<string, { fails: number; start: number }>();
  const rows = await Promise.all(users.map(async (u, i) => {
    const { hash, salt } = await hashPassword(u.password);
    return { id: `user-${i}`, username: u.username, displayName: u.username, hash, salt };
  }));
  const db = {
    prepare(sql: string) {
      let args: unknown[] = [];
      const stmt = {
        bind(...a: unknown[]) { args = a; return stmt; },
        async first<T>(): Promise<T | null> {
          if (sql.includes("FROM users WHERE lower(username)")) {
            return (rows.find((r) => r.username.toLowerCase() === args[0]) ?? null) as T | null;
          }
          if (sql.includes("FROM users")) return null;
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
          return {};
        },
      };
      return stmt;
    },
  };
  return { env: { DB: db as unknown as D1Database }, attempts };
}

const url = new URL("https://pingoapp.me/api/auth/login");
const signIn = (env: { DB: D1Database }, ip: string, username: string, password: string) =>
  handleAccount(new Request(url, { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": ip },
    body: JSON.stringify({ username, password }) }), env, url);

afterEach(() => vi.restoreAllMocks());

describe("SEC-015: a successful sign-in does not reset the IP limit", () => {
  it("four failures, one success on the attacker's own account, then four more failures: the limit still holds", async () => {
    const { env } = await fakeDb([{ username: "mine", password: "Correct-pass-1" }]);
    const ip = "203.0.113.7";
    for (let i = 0; i < 4; i++) await signIn(env, ip, `victim${i}`, "wrong-pass-1");
    expect((await signIn(env, ip, "mine", "Correct-pass-1"))!.status).toBe(200);
    const after: number[] = [];
    for (let i = 0; i < 4; i++) after.push((await signIn(env, ip, `victim${i}`, "wrong-pass-1"))!.status);
    // Expected: the sixth failure from this IP is refused. Before the fix the success cleared the counter, so none were refused.
    expect(after).toContain(429);
  });
});

describe("SEC-004: sign-up is limited per IP", () => {
  it("the eleventh sign-up from one IP is refused; another IP is not affected", async () => {
    const { env } = await fakeDb();
    const register = (ip: string, n: number) => handleAccount(
      new Request("https://pingoapp.me/api/auth/register", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": ip },
        body: JSON.stringify({ username: `newuser${n}`, password: "Passw0rd-test" }) }),
      env, new URL("https://pingoapp.me/api/auth/register"));
    const codes: number[] = [];
    for (let i = 0; i < 11; i++) codes.push((await register("198.51.100.90", i))!.status);
    expect(codes.slice(0, 10).every((c) => c === 201)).toBe(true);
    expect(codes[10]).toBe(429);
    expect((await register("198.51.100.91", 99))!.status).toBe(201);
  });
});

describe("SEC-005: unknown user costs the same password work as a wrong password", () => {
  it("both paths run one PBKDF2 derivation", async () => {
    const { env } = await fakeDb([{ username: "known", password: "Correct-pass-1" }]);
    const spy = vi.spyOn(crypto.subtle, "deriveBits");
    await signIn(env, "198.51.100.60", "known", "wrong-pass-1");
    const wrongPassword = spy.mock.calls.length;
    spy.mockClear();
    await signIn(env, "198.51.100.61", "nobody-here", "wrong-pass-1");
    const unknownUser = spy.mock.calls.length;
    expect(unknownUser).toBe(wrongPassword);
    expect(unknownUser).toBeGreaterThanOrEqual(1);
  });
});
