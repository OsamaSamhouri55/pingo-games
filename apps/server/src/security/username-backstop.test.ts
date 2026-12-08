// SEC-016: a username-wide backstop. Wrong sign-ins to one username from many addresses must stop, not just the
// per-address counter (which a guesser avoids by changing address).
import { describe, expect, it } from "vitest";
import { handleAccount } from "../accounts";
import { ADMIN_PIN_LIMIT, applyAttempt, type Counter } from "../login-limiter";


type Row = { id: string; username: string | null; display_name: string; password_hash: string | null; password_salt: string | null };
type Sess = { token_hash: string; user_id: string; expires_at: number };

function fakeDb() {
  const users: Row[] = [];
  const sessions: Sess[] = [];
  const statement = (sql: string) => {
    let args: unknown[] = [];
    const s = {
      bind(...a: unknown[]) { args = a; return s; },
      async first<T>(): Promise<T | null> {
        if (sql.includes("FROM users WHERE username = ? COLLATE NOCASE")) {
          const u = users.find((x) => x.username !== null && x.username.toLowerCase() === String(args[0]).toLowerCase());
          return (u ? { id: u.id, username: u.username, displayName: u.display_name, hash: u.password_hash, salt: u.password_salt } : null) as T | null;
        }
        return null;
      },
      async all<T>() { return { results: [] as T[] }; },
      async run() {
        if (sql.startsWith("INSERT INTO users (id, username")) {
          const [id, username, display_name, password_hash, password_salt] = args as string[];
          if (users.some((u) => u.username?.toLowerCase() === username.toLowerCase())) throw new Error("UNIQUE constraint failed: users.username");
          users.push({ id, username, display_name, password_hash, password_salt });
        } else if (sql.startsWith("INSERT INTO sessions")) {
          const [token_hash, user_id, expires_at] = args as [string, string, number];
          sessions.push({ token_hash, user_id, expires_at });
        }
        return {};
      },
    };
    return s;
  };
  return { prepare: statement, batch: async () => [] };
}

function fakeLimiter() {
  const counters = new Map<string, Counter>();
  const sinces = new Map<string, number>();
  const namespace = {
    idFromName: (name: string) => name,
    get: (id: string) => ({
      fetch: async (req: Request) => {
        const path = new URL(req.url).pathname;
        if (path === "/reserve") {
          const body = (await req.json()) as { max: number; windowMs: number; since?: number };
          const { counter, locked } = applyAttempt(counters.get(id), Date.now(), { max: body.max, windowMs: body.windowMs }, body.since ?? 0);
          counters.set(id, counter);
          return Response.json({ locked });
        }
        if (path === "/clear") { counters.delete(id); return Response.json({ ok: true }); }
        if (path === "/reset") { sinces.set(id, Date.now()); return Response.json({ ok: true }); }
        if (path === "/since") return Response.json({ since: sinces.get(id) ?? 0 });
        return new Response("not found", { status: 404 });
      },
    }),
  };
  return namespace as unknown as DurableObjectNamespace;
}

const BASE = "https://pingoapp.me";

function setup() {
  const env = { DB: fakeDb() as unknown as D1Database, LIMITER: fakeLimiter() };
  let ipSeq = 0;
  // A fresh address for each call unless one is given, so the sign-up cap never interferes.
  const call = (path: string, body: unknown, ip: string = `198.51.100.${++ipSeq % 250}`) => {
    const url = new URL(path, BASE);
    const req = new Request(url, {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": ip },
      body: JSON.stringify(body),
    });
    return handleAccount(req, env, url) as Promise<Response>;
  };
  const register = (username: string, password: string, displayName?: string, ip?: string) =>
    call("/api/auth/register", { username, password, displayName }, ip);
  const login = (username: string, password: string, ip: string) =>
    call("/api/auth/login", { username, password }, ip);
  return { register, login };
}

describe("SEC-016: a username-wide sign-in backstop", () => {
  it("guessing that rotates addresses is stopped (60 wrong sign-ins from 60 addresses)", async () => {
    const { register, login } = setup();
    expect((await register("ali_01", "secret123", undefined, "203.0.113.1")).status).toBe(201);
    const statuses: number[] = [];
    for (let i = 1; i <= 60; i++) {
      statuses.push((await login("ali_01", "wrong-guess-1", `203.0.113.${i + 10}`)).status);
    }
    expect(statuses).toContain(429);
    // Once the username is locked, a fresh address cannot sign in either.
    expect(statuses.slice(-1)[0]).toBe(429);
  }, 60_000);
});

// BIZ-020: the owner PIN limit is 5 attempts per 10 minutes (PLAN section 4), not the sign-in window.
describe("BIZ-020: the owner PIN lock", () => {
  it("is 5 attempts in a 10-minute window", () => {
    expect(ADMIN_PIN_LIMIT).toEqual({ max: 5, windowMs: 10 * 60 * 1000 });
  });
});
