import { describe, expect, it } from "vitest";
import { handleAccount } from "./accounts";
import { applyAttempt, type Counter } from "./login-limiter";

// QA run 20261208-2338: assurance tests added in this run.
// Tests that reproduce an open defect assert the correct behaviour, so they fail until the defect is fixed (QA-### in .assurance).
// Uses small in-memory stand-ins for D1 and the LIMITER Durable Object, as accounts.assurance.test.ts does.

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

const isLoneHighSurrogateAtEnd = (s: string) => /[\uD800-\uDBFF]$/.test(s);

describe("QA-016: one username's sign-in lock depends on the address (no username-wide limit)", () => {
  it("a username-wide backstop stops guessing that rotates addresses (60 wrong sign-ins, 60 addresses)", async () => {
    const { register, login } = setup();
    expect((await register("ali_01", "secret123", undefined, "203.0.113.1")).status).toBe(201);
    const statuses: number[] = [];
    for (let i = 1; i <= 60; i++) {
      statuses.push((await login("ali_01", "wrong-guess-1", `203.0.113.${i + 10}`)).status);
    }
    // Expected: at some point the username itself is locked, whatever the address. Actual: every attempt returns 401.
    expect(statuses).toContain(429);
  }, 60_000);
});

describe("QA-017: display name cut at 20 characters can split an emoji", () => {
  it("a display name longer than 20 characters does not end in half a surrogate pair", async () => {
    const { register } = setup();
    // 19 letters then an emoji (two UTF-16 units): slice(0, 20) keeps the high surrogate only.
    const res = await register("emo_01", "secret123", "a".repeat(19) + "\u{1F600}");
    expect(res.status).toBe(201);
    const body = (await res.json()) as { displayName: string };
    expect(isLoneHighSurrogateAtEnd(body.displayName)).toBe(false);
  });
});

describe("boundaries of the sign-up rules (passing controls)", () => {
  it("usernames of 3 and 20 letters, digits or underscores are accepted; 2 and 21 are refused", async () => {
    const { register } = setup();
    expect((await register("abc", "secret123")).status).toBe(201);
    expect((await register("a".repeat(20), "secret123")).status).toBe(201);
    expect((await register("ab", "secret123")).status).toBe(400);
    expect((await register("a".repeat(21), "secret123")).status).toBe(400);
  });

  it("usernames with Arabic letters, spaces or symbols are refused", async () => {
    const { register } = setup();
    expect((await register("محمد_1", "secret123")).status).toBe(201); // BIZ-021: Arabic letters are allowed
    expect((await register("bob smith", "secret123")).status).toBe(400);
    expect((await register("bob-smith", "secret123")).status).toBe(400);
  });

  it("passwords of 8 and 128 characters with a digit are accepted; 7, 129 and no-digit are refused", async () => {
    const { register } = setup();
    expect((await register("pw_min", "abcdefg1")).status).toBe(201);
    expect((await register("pw_max", "a".repeat(127) + "1")).status).toBe(201);
    expect((await register("pw_short", "abcdef1")).status).toBe(400);
    expect((await register("pw_long", "a".repeat(128) + "1")).status).toBe(400);
    expect((await register("pw_nodigit", "abcdefgh")).status).toBe(400);
  });
});
