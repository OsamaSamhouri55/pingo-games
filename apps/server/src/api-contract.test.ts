import { describe, expect, it } from "vitest";
import { handleAccount, type AccountEnv } from "./accounts";
import { fakeLimiter } from "./security/limiter-fake";

// Negative-case tests for the account API. The database stub throws if a route touches the users or sessions
// tables, so each test proves the check runs before any account data is read or written. Rate-limit bookkeeping
// (login_attempts, SEC-004) is allowed and reports "no rows".
const untouchedDb: AccountEnv["DB"] = {
  prepare(sql: string) {
    if (/\b(users|sessions)\b/.test(sql)) {
      throw new Error("account table touched before the request was rejected");
    }
    const stmt = {
      bind: () => stmt,
      first: async () => null,
      all: async () => ({ results: [] }),
      run: async () => ({ success: true }),
    };
    return stmt;
  },
  batch: async () => [],
} as unknown as AccountEnv["DB"];
const env: AccountEnv = { DB: untouchedDb, LIMITER: fakeLimiter().LIMITER };

function req(path: string, init: RequestInit = {}): [Request, URL] {
  const url = new URL(`https://pingoapp.me${path}`);
  return [new Request(url, init), url];
}

async function call(path: string, init: RequestInit = {}, e: AccountEnv = env): Promise<Response | null> {
  const [request, url] = req(path, init);
  return handleAccount(request, e, url);
}

const postJson = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

describe("account API: logged-out callers are refused before any data is touched", () => {
  it("saved-games list needs a session", async () => {
    const res = await call("/api/account/games");
    expect(res?.status).toBe(401);
    expect(await res?.json()).toEqual({ error: "not_logged_in" });
  });

  it("removing a saved game from history needs a session", async () => {
    const res = await call("/api/account/games/remove", postJson({ id: "abc" }));
    expect(res?.status).toBe(401);
    expect(await res?.json()).toEqual({ error: "not_logged_in" });
  });

  it("delete my data needs a session", async () => {
    const res = await call("/api/account/delete", postJson({ confirm: "DELETE" }));
    expect(res?.status).toBe(401);
    expect(await res?.json()).toEqual({ error: "not_logged_in" });
  });
});

describe("account API: registration rejects bad input before the insert", () => {
  it("rejects a username that is too short", async () => {
    const res = await call("/api/auth/register", postJson({ username: "ab", password: "password1" }));
    expect(res?.status).toBe(400);
    expect(await res?.json()).toEqual({ error: "bad_username" });
  });

  it("rejects a username with a space or an Arabic letter", async () => {
    const res = await call("/api/auth/register", postJson({ username: "osama samhouri", password: "password1" }));
    expect(res?.status).toBe(400);
    expect(await res?.json()).toEqual({ error: "bad_username" });
  });

  it("rejects a password with no digit", async () => {
    const res = await call("/api/auth/register", postJson({ username: "player_one", password: "onlyletters" }));
    expect(res?.status).toBe(400);
    expect(await res?.json()).toEqual({ error: "bad_password" });
  });

  it("rejects a missing body", async () => {
    const res = await call("/api/auth/register", { method: "POST" });
    expect(res?.status).toBe(400);
    expect(await res?.json()).toEqual({ error: "bad_username" });
  });
});

describe("account API: routing and error shape", () => {
  it("returns a JSON 404 for an unknown auth path", async () => {
    const res = await call("/api/auth/nope");
    expect(res?.status).toBe(404);
    expect(res?.headers.get("content-type")).toContain("application/json");
    expect(await res?.json()).toEqual({ error: "not_found" });
  });

  it("leaves non-account paths to the rest of the Worker", async () => {
    expect(await call("/api/rooms/ABCD")).toBeNull();
  });

  it("reports Google sign-in as not configured instead of failing", async () => {
    const res = await call("/api/auth/google", { method: "GET" });
    expect(res?.status).toBe(503);
    expect(await res?.json()).toEqual({ error: "google_not_configured" });
  });
});
