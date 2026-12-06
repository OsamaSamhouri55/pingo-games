import { describe, expect, it } from "vitest";
import { handleAccount, type AccountEnv } from "./accounts";

// OPS-011: Google sign-in needs both the client ID and the secret. With only one set it must be switched off
// at the start of sign-in too, not only at the callback.
const noDb = {} as AccountEnv["DB"];

async function startGoogle(env: Partial<AccountEnv>) {
  const url = new URL("https://pingoapp.me/api/auth/google");
  const limiter = {} as AccountEnv["LIMITER"]; // not used by the Google start route
  return handleAccount(new Request(url), { DB: noDb, LIMITER: limiter, ...env }, url);
}

describe("Google sign-in configuration (OPS-011)", () => {
  it("is off when only the client ID is set", async () => {
    const res = await startGoogle({ GOOGLE_CLIENT_ID: "id-only" });
    expect(res?.status).toBe(503);
    expect(await res?.json()).toEqual({ error: "google_not_configured" });
  });

  it("is off when only the client secret is set", async () => {
    const res = await startGoogle({ GOOGLE_CLIENT_SECRET: "secret-only" });
    expect(res?.status).toBe(503);
  });

  it("starts the Google redirect when both are set", async () => {
    const res = await startGoogle({ GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret" });
    expect(res?.status).toBe(302);
    expect(res?.headers.get("location")).toContain("accounts.google.com");
  });
});
