// SEC-011: the Google OAuth state cookie is checked and cleared after use. Google's endpoints are stubbed.
import { afterEach, describe, expect, it, vi } from "vitest";
import { handleAccount } from "../accounts";

const STATE = "a".repeat(64);
const env = {
  DB: { prepare: () => ({ bind: () => ({ first: async () => null, run: async () => ({}) }), first: async () => null, run: async () => ({}) }) } as unknown as D1Database,
  GOOGLE_CLIENT_ID: "test-client",
  GOOGLE_CLIENT_SECRET: "test-secret",
};
const callback = (cookie: string | null, state: string) => {
  const headers: Record<string, string> = {};
  if (cookie) headers.cookie = cookie;
  const u = new URL(`https://pingoapp.me/api/auth/google/callback?code=abc&state=${state}`);
  return handleAccount(new Request(u, { headers }), env, u);
};

afterEach(() => vi.unstubAllGlobals());

describe("SEC-011: Google OAuth state", () => {
  it("refuses a callback whose state does not match the cookie", async () => {
    const res = await callback(`pingo_oauth=${STATE}`, "b".repeat(64));
    expect(res!.status).toBe(400);
  });

  it("refuses a callback with no state cookie", async () => {
    const res = await callback(null, STATE);
    expect(res!.status).toBe(400);
  });

  it("on success, clears the one-time state cookie and sets the session", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (url.includes("oauth2.googleapis.com")) return new Response(JSON.stringify({ access_token: "t" }), { status: 200 });
      return new Response(JSON.stringify({ sub: "google-sub-1", name: "Gina" }), { status: 200 });
    }));
    const res = await callback(`pingo_oauth=${STATE}`, STATE);
    expect(res!.status).toBe(302);
    const cookies = res!.headers.getSetCookie();
    expect(cookies.some((c) => c.startsWith("pingo_session=") && !c.includes("Max-Age=0"))).toBe(true);
    expect(cookies.some((c) => c.startsWith("pingo_oauth=") && c.includes("Max-Age=0"))).toBe(true);
  });
});
