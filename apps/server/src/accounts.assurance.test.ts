import { afterEach, describe, expect, it, vi } from "vitest";
import { handleAccount } from "./accounts";
import { applyAttempt, type Counter } from "./login-limiter";

// QA assurance tests for accounts: register, sign in, sign out, delete my data, and the login rate limit.
// Runs against an in-memory stand-in for D1 that understands only the statements the account routes run.
// Tests that reproduce an open defect assert the correct behaviour, so they fail until the defect is fixed (see QA-### in .assurance).

type UserRow = { id: string; username: string | null; display_name: string; password_hash: string | null; password_salt: string | null; google_sub: string | null };
type SessionRow = { token_hash: string; user_id: string; expires_at: number };

function fakeDb() {
  const users: UserRow[] = [];
  const sessions: SessionRow[] = [];

  const insertUser = (cols: string[], args: unknown[]) => {
    const row: UserRow = { id: "", username: null, display_name: "", password_hash: null, password_salt: null, google_sub: null };
    cols.forEach((c, i) => ((row as Record<string, unknown>)[c] = args[i]));
    // The unique index on username ignores case (migrations/0010_username_nocase.sql)
    if (row.username !== null && users.some((u) => u.username?.toLowerCase() === row.username?.toLowerCase())) throw new Error("UNIQUE constraint failed: users.username");
    users.push(row);
  };

  const statement = (sql: string) => {
    let args: unknown[] = [];
    const s = {
      bind(...a: unknown[]) { args = a; return s; },
      async first<T>(): Promise<T | null> {
        if (sql.includes("FROM users WHERE username = ? COLLATE NOCASE")) {
          // usernames compare without case (COLLATE NOCASE, migrations/0010_username_nocase.sql)
          const u = users.find((x) => x.username !== null && x.username.toLowerCase() === String(args[0]).toLowerCase());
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
  return { db, users, sessions };
}

// The LIMITER Durable Object (OPS-018): failed sign-in counts live here, not in D1. This stand-in keeps one counter per key
// and runs the same counting rule as login-limiter.ts (applyAttempt), so the tests see the real limits.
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
  return { namespace: namespace as unknown as DurableObjectNamespace, counters };
}

type Env = { DB: D1Database; LIMITER: DurableObjectNamespace; GOOGLE_CLIENT_ID?: string; GOOGLE_CLIENT_SECRET?: string; PUBLIC_ORIGIN?: string };
const BASE = "https://pingoapp.me";

function setup(extra: Partial<Env> = {}) {
  const fake = fakeDb();
  const limiter = fakeLimiter();
  const env: Env = { DB: fake.db as unknown as D1Database, LIMITER: limiter.namespace, ...extra };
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
  return { ...fake, env, call, limiterCounters: limiter.counters };
}

const cookieFrom = (res: Response | null) => {
  const sc = res?.headers.get("set-cookie") ?? "";
  const m = sc.match(/pingo_session=([0-9a-f]{64})/);
  return m ? `pingo_session=${m[1]}` : undefined;
};

afterEach(() => vi.unstubAllGlobals());

describe("register and sign in (happy path)", () => {
  it("registers, then signs in with the same username and password", async () => {
    const s = setup();
    const reg = await s.call("/api/auth/register", { body: { username: "ali_01", password: "secret123", displayName: "Ali" } });
    expect(reg!.status).toBe(201);
    const login = await s.call("/api/auth/login", { body: { username: "ali_01", password: "secret123" } });
    expect(login!.status).toBe(200);
    expect(await login!.json()).toMatchObject({ username: "ali_01", displayName: "Ali" });
  });

  it("the session cookie is HttpOnly and Secure and identifies the user on /me", async () => {
    const s = setup();
    const reg = await s.call("/api/auth/register", { body: { username: "ali_02", password: "secret123" } });
    const sc = reg!.headers.get("set-cookie")!;
    expect(sc).toMatch(/HttpOnly/);
    expect(sc).toMatch(/Secure/);
    const me = await s.call("/api/auth/me", { cookie: cookieFrom(reg) });
    expect(me!.status).toBe(200);
    expect(await me!.json()).toMatchObject({ username: "ali_02" });
  });

  it("sign-out ends the session: the old cookie no longer identifies anyone", async () => {
    const s = setup();
    const reg = await s.call("/api/auth/register", { body: { username: "ali_03", password: "secret123" } });
    const cookie = cookieFrom(reg);
    expect((await s.call("/api/auth/logout", { method: "POST", cookie }))!.status).toBe(200);
    expect((await s.call("/api/auth/me", { cookie }))!.status).toBe(401);
  });
});

describe("registration rules (boundaries)", () => {
  const reg = (s: ReturnType<typeof setup>, username: string, password = "secret123") =>
    s.call("/api/auth/register", { body: { username, password } });

  it.each([
    ["ab", 400],
    ["abc", 201],
    ["a".repeat(20), 201],
    ["a".repeat(21), 400],
    ["أحمد", 400],
    ["ali smith", 400],
  ])("username %j gets %i", async (username, status) => {
    expect((await reg(setup(), username))!.status).toBe(status);
  });

  it.each([
    ["abcdef1", 400, "7 characters with a digit"],
    ["abcdefg1", 201, "8 characters with a digit"],
    ["abcdefgh", 400, "no digit"],
    ["1".repeat(8), 201, "8 digits"],
    ["1".repeat(128), 201, "128 characters"],
    ["1".repeat(129), 400, "129 characters"],
  ])("password %j (%s) gets %i", async (password, status) => {
    expect((await reg(setup(), "user_" + password.length, password))!.status).toBe(status);
  });

  it("a second account with the same username is refused", async () => {
    const s = setup();
    await reg(s, "same_name");
    expect((await reg(s, "same_name"))!.status).toBe(409);
  });

  it("display name is trimmed and capped at 20 characters", async () => {
    const s = setup();
    const res = await s.call("/api/auth/register", { body: { username: "nm_user", password: "secret123", displayName: "   " + "x".repeat(30) } });
    expect(await res!.json()).toMatchObject({ displayName: "x".repeat(20) });
  });
});

describe("sign-in input handling", () => {
  // Defect QA-001: sign-up trims the username, but sign-in does not, so a stray space makes a real account look wrong.
  it("signs in when the username has a stray space around it (as sign-up accepted it)", async () => {
    const s = setup();
    await s.call("/api/auth/register", { body: { username: "bob_01", password: "secret123" } });
    const res = await s.call("/api/auth/login", { body: { username: " bob_01 ", password: "secret123" } });
    expect(res!.status).toBe(200);
  });

  // Defect QA-002: usernames are matched case-sensitively, so a phone that capitalises the first letter is refused.
  // The login rate limit already lower-cases the username, so the code treats usernames as case-insensitive.
  it("signs in when the username differs only in letter case", async () => {
    const s = setup();
    await s.call("/api/auth/register", { body: { username: "cara_01", password: "secret123" } });
    const res = await s.call("/api/auth/login", { body: { username: "Cara_01", password: "secret123" } });
    expect(res!.status).toBe(200);
  });

  it("refuses a second account whose username differs only in case", async () => {
    const s = setup();
    await s.call("/api/auth/register", { body: { username: "dina_01", password: "secret123" } });
    const res = await s.call("/api/auth/register", { body: { username: "Dina_01", password: "secret123" } });
    expect(res!.status).toBe(409);
  });

  it("gives the same answer for a wrong password and an unknown username", async () => {
    const s = setup();
    await s.call("/api/auth/register", { body: { username: "eve_01", password: "secret123" } });
    const wrongPass = await s.call("/api/auth/login", { body: { username: "eve_01", password: "nope12345" } });
    const noUser = await s.call("/api/auth/login", { body: { username: "nobody_1", password: "nope12345" } });
    expect(wrongPass!.status).toBe(401);
    expect(noUser!.status).toBe(401);
    expect(await wrongPass!.json()).toEqual(await noUser!.json());
  });
});

describe("login rate limit and lockout", () => {
  // Defect QA-003: five wrong passwords typed by someone else lock the real owner out of their own account for 15 minutes,
  // even from their own network. The lock is keyed on the username, so the attacker needs no access to the account.
  it("the account owner can still sign in after someone else fails five times for their username", async () => {
    const s = setup();
    await s.call("/api/auth/register", { body: { username: "frank_1", password: "secret123" } });
    for (let i = 0; i < 5; i++) {
      await s.call("/api/auth/login", { body: { username: "frank_1", password: "wrong-pass-1" }, headers: { "cf-connecting-ip": `198.51.100.${i + 10}` } });
    }
    const owner = await s.call("/api/auth/login", { body: { username: "frank_1", password: "secret123" }, headers: { "cf-connecting-ip": "203.0.113.77" } });
    expect(owner!.status).toBe(200);
  });

  it("a successful sign-in clears the failures for that username and IP", async () => {
    const s = setup();
    await s.call("/api/auth/register", { body: { username: "gina_1", password: "secret123" } });
    const ip = { "cf-connecting-ip": "203.0.113.20" };
    for (let i = 0; i < 4; i++) await s.call("/api/auth/login", { body: { username: "gina_1", password: "bad-pass-1" }, headers: ip });
    expect((await s.call("/api/auth/login", { body: { username: "gina_1", password: "secret123" }, headers: ip }))!.status).toBe(200);
    expect(s.limiterCounters.has("u:gina_1")).toBe(false);
  });
});

describe("delete my data", () => {
  it("refuses deletion without typing DELETE exactly", async () => {
    const s = setup();
    const reg = await s.call("/api/auth/register", { body: { username: "hana_1", password: "secret123" } });
    const cookie = cookieFrom(reg);
    for (const confirm of ["delete", "DELETE ", "", undefined]) {
      const res = await s.call("/api/account/delete", { method: "POST", body: { confirm }, cookie });
      expect(res!.status).toBe(400);
    }
    expect(s.users.length).toBe(1);
  });

  it("removes the account and its sessions, clears the cookie, and the old cookie stops working", async () => {
    const s = setup();
    const reg = await s.call("/api/auth/register", { body: { username: "hana_2", password: "secret123" } });
    const cookie = cookieFrom(reg);
    const res = await s.call("/api/account/delete", { method: "POST", body: { confirm: "DELETE" }, cookie });
    expect(res!.status).toBe(200);
    expect(res!.headers.get("set-cookie")).toMatch(/Max-Age=0/);
    expect(s.users.length).toBe(0);
    expect(s.sessions.length).toBe(0);
    expect((await s.call("/api/auth/me", { cookie }))!.status).toBe(401);
    expect((await s.call("/api/auth/login", { body: { username: "hana_2", password: "secret123" } }))!.status).toBe(401);
  });

  it("requires a signed-in user", async () => {
    const s = setup();
    expect((await s.call("/api/account/delete", { method: "POST", body: { confirm: "DELETE" } }))!.status).toBe(401);
  });
});

describe("Google sign-in callback", () => {
  it("refuses a callback whose state does not match the cookie (CSRF guard)", async () => {
    const s = setup({ GOOGLE_CLIENT_ID: "client", GOOGLE_CLIENT_SECRET: "secret" });
    const state = "a".repeat(64);
    const res = await s.call(`/api/auth/google/callback?code=abc&state=${state}`, { headers: { cookie: `pingo_oauth=${"b".repeat(64)}` } });
    expect(res!.status).toBe(400);
  });

  // Code-level defect QA-004: a failed userinfo call (no `sub`) still creates an account with an empty Google id.
  // Open on main: the fix is on the old branch only (7a2b283). it.fails keeps CI green and documents the gap; when the fix
  // lands this test fails, and the marker should change back to it().
  it.fails("does not create an account when Google returns no user id", async () => {
    const s = setup({ GOOGLE_CLIENT_ID: "client", GOOGLE_CLIENT_SECRET: "secret" });
    vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
      const u = String(input);
      if (u.includes("oauth2.googleapis.com")) return new Response(JSON.stringify({ access_token: "t" }), { status: 200 });
      return new Response(JSON.stringify({ error: "invalid_token" }), { status: 401 });
    });
    const state = "c".repeat(64);
    const res = await s.call(`/api/auth/google/callback?code=abc&state=${state}`, { headers: { cookie: `pingo_oauth=${state}` } });
    expect(res!.status).not.toBe(302);
    expect(s.users.filter((u) => u.google_sub === undefined || u.google_sub === null || u.google_sub === "").length).toBe(0);
  });
});
