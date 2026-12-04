import { describe, expect, it } from "vitest";
import { fakeLimiter } from "./limiter-fake";
import { handleAccount } from "../accounts";

// BIZ-002 (owner decision: keep 5 failures per username and accept the lockout risk). The owner unlocks an account
// with the admin PIN (ADMIN_PIN, a Worker secret). The unlock is rate-limited per IP.

type UserRow = { id: string; username: string | null; display_name: string; password_hash: string | null; password_salt: string | null; google_sub: string | null };
type SessionRow = { token_hash: string; user_id: string; expires_at: number };

function fakeDb() {
  const users: UserRow[] = [];
  const sessions: SessionRow[] = [];
  const attempts = new Map<string, { fails: number; start: number }>();

  const insertUser = (cols: string[], args: unknown[]) => {
    const row: UserRow = { id: "", username: null, display_name: "", password_hash: null, password_salt: null, google_sub: null };
    cols.forEach((c, i) => ((row as Record<string, unknown>)[c] = args[i]));
    // SQLite UNIQUE on username is case-sensitive, like the real schema (migrations/0002_accounts.sql)
    if (row.username !== null && users.some((u) => u.username === row.username)) throw new Error("UNIQUE constraint failed: users.username");
    users.push(row);
  };

  const statement = (sql: string) => {
    let args: unknown[] = [];
    const s = {
      bind(...a: unknown[]) { args = a; return s; },
      async first<T>(): Promise<T | null> {
        if (sql.includes("FROM login_attempts")) {
          const r = attempts.get(args[0] as string);
          return (r ? { fails: r.fails, start: r.start } : null) as T | null;
        }
        if (sql.includes("FROM users WHERE lower(username) = ?") || sql.includes("FROM users WHERE username = ?")) {
          // usernames compare without case, as the account routes now query them
          const u = users.find((x) => x.username !== null && x.username.toLowerCase() === args[0]);
          return (u ? { id: u.id, username: u.username, displayName: u.display_name, hash: u.password_hash, salt: u.password_salt } : null) as T | null;
        }
        if (sql.includes("FROM users WHERE google_sub = ?")) {
          const u = users.find((x) => x.google_sub === args[0]);
          return (u ? { id: u.id } : null) as T | null;
        }
        if (sql.includes("FROM sessions s JOIN users u")) {
          const now = args[1] as number;
          const sess = sessions.find((x) => x.token_hash === args[0] && x.expires_at > now);
          const u = sess && users.find((x) => x.id === sess.user_id);
          return (u ? { id: u.id, displayName: u.display_name, username: u.username } : null) as T | null;
        }
        return null;
      },
      async all<T>(): Promise<{ results: T[] }> {
        return { results: [] };
      },
      async run() {
        if (sql.startsWith("INSERT INTO users (id, username")) {
          insertUser(["id", "username", "display_name", "password_hash", "password_salt"], args);
        } else if (sql.startsWith("INSERT INTO users (id, display_name, google_sub)")) {
          // binds undefined when Google's userinfo has no sub; the fake accepts it and stores it as-is
          insertUser(["id", "display_name", "google_sub"], args);
        } else if (sql.startsWith("INSERT INTO sessions")) {
          const [token_hash, user_id, expires_at] = args as [string, string, number];
          sessions.push({ token_hash, user_id, expires_at });
        } else if (sql.startsWith("INSERT INTO login_attempts")) {
          const [key, , now] = args as [string, number, number, number, number, number, number];
          const cur = attempts.get(key);
          if (!cur) attempts.set(key, { fails: 1, start: now });
          else if (now - cur.start < 15 * 60 * 1000) cur.fails += 1;
          else attempts.set(key, { fails: 1, start: now });
        } else if (sql.startsWith("DELETE FROM login_attempts")) {
          attempts.delete(args[0] as string);
        } else if (sql.startsWith("DELETE FROM sessions WHERE token_hash")) {
          const i = sessions.findIndex((x) => x.token_hash === args[0]);
          if (i >= 0) sessions.splice(i, 1);
        } else if (sql.startsWith("DELETE FROM sessions WHERE user_id")) {
          for (let i = sessions.length - 1; i >= 0; i--) if (sessions[i].user_id === args[0]) sessions.splice(i, 1);
        } else if (sql.startsWith("DELETE FROM users WHERE id")) {
          const i = users.findIndex((x) => x.id === args[0]);
          if (i >= 0) users.splice(i, 1);
        }
        return {};
      },
    };
    return s;
  };

  const db = {
    prepare: statement,
    batch: async (stmts: { run: () => Promise<unknown> }[]) => {
      for (const st of stmts) await st.run();
      return [];
    },
  };
  return { db, users, sessions, attempts };
}

type Env = { DB: D1Database; LIMITER: DurableObjectNamespace; ROOM?: DurableObjectNamespace; ADMIN_PIN?: string; GOOGLE_CLIENT_ID?: string; GOOGLE_CLIENT_SECRET?: string; PUBLIC_ORIGIN?: string };
const BASE = "https://pingoapp.me";

function setup(extra: Partial<Env> = {}) {
  const fake = fakeDb();
  const lim = fakeLimiter();
  const env: Env = { DB: fake.db as unknown as D1Database, LIMITER: lim.LIMITER, ...extra };
  const call = (path: string, init: { method?: string; body?: unknown; headers?: Record<string, string>; cookie?: string } = {}) => {
    const url = new URL(path, BASE);
    const headers: Record<string, string> = { ...(init.headers ?? {}) };
    if (init.body !== undefined) headers["content-type"] = "application/json";
    if (init.cookie) headers.cookie = init.cookie;
    const req = new Request(url, {
      method: init.method ?? (init.body !== undefined ? "POST" : "GET"),
      headers,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
    return handleAccount(req, env, url);
  };
  return { ...fake, attempts: lim.counters, env, call };
}


const cookieFrom = (res: Response | null) => {
  const sc = res?.headers.get("set-cookie") ?? "";
  const m = sc.match(/pingo_session=([0-9a-f]{64})/);
  return m ? `pingo_session=${m[1]}` : undefined;
};
const unlock = (s: ReturnType<typeof setup>, body: object, ip = "198.51.100.90") =>
  s.call("/api/admin/unlock", { method: "POST", body, headers: { "cf-connecting-ip": ip } });
// Failures come from one address (a lock is per username and address, QA-007).
const fail = (s: ReturnType<typeof setup>, username: string, _i: number) =>
  s.call("/api/auth/login", { body: { username, password: "wrong-pass-1" }, headers: { "cf-connecting-ip": "203.0.113.99" } });

describe("owner unlocks a locked username (BIZ-002)", () => {
  it("a locked username can be unlocked with the admin PIN, then signs in", async () => {
    const s = setup({ ADMIN_PIN: "owner-pin-2026" });
    await s.call("/api/auth/register", { body: { username: "lock_me", password: "secret123" } });
    for (let i = 0; i < 5; i++) await fail(s, "lock_me", i);
    expect((await s.call("/api/auth/login", { body: { username: "lock_me", password: "secret123" }, headers: { "cf-connecting-ip": "203.0.113.99" } }))!.status).toBe(429);
    expect((await unlock(s, { username: "lock_me", pin: "owner-pin-2026" }))!.status).toBe(200);
    expect((await s.call("/api/auth/login", { body: { username: "lock_me", password: "secret123" }, headers: { "cf-connecting-ip": "203.0.113.99" } }))!.status).toBe(200);
  });

  it("a wrong PIN does not unlock the account", async () => {
    const s = setup({ ADMIN_PIN: "owner-pin-2026" });
    await s.call("/api/auth/register", { body: { username: "lock_two", password: "secret123" } });
    for (let i = 0; i < 5; i++) await fail(s, "lock_two", i);
    expect((await unlock(s, { username: "lock_two", pin: "guess-1234" }))!.status).toBe(403);
    expect((await s.call("/api/auth/login", { body: { username: "lock_two", password: "secret123" }, headers: { "cf-connecting-ip": "203.0.113.99" } }))!.status).toBe(429);
  });

  it("repeated wrong PINs from one IP are themselves refused", async () => {
    const s = setup({ ADMIN_PIN: "owner-pin-2026" });
    const codes: number[] = [];
    for (let i = 0; i < 7; i++) codes.push((await unlock(s, { username: "x", pin: "nope" }, "198.51.100.91"))!.status);
    expect(codes.slice(0, 5).every((c) => c === 403)).toBe(true);
    expect(codes[6]).toBe(429);
  });

  it("refuses everything when no admin PIN is configured", async () => {
    const s = setup();
    expect((await unlock(s, { username: "x", pin: "anything" }))!.status).toBe(503);
  });
});
