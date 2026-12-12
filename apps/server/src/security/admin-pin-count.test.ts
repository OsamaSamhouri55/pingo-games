// BIZ-020 (9 Dec 2026): 5 wrong owner PINs from one address lock the unlock for 10 minutes (PLAN section 4).
// A correct PIN is never counted, so it is not refused by the attempts before it.
import { describe, expect, it } from "vitest";
import { fakeLimiter } from "./limiter-fake";
import { handleAccount } from "../accounts";

const PIN = "owner-pin-2026"; // SEC-021: at least 10 characters
const ip = "203.0.113.9";

function unlock(env: unknown, pin: string) {
  const request = new Request("https://pingo.test/api/admin/unlock", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": ip },
    body: JSON.stringify({ username: "someone", pin }),
  });
  return handleAccount(request, env as never, new URL(request.url)) as Promise<Response>;
}

describe("owner PIN unlock counts only wrong PINs (BIZ-020)", () => {
  it("5 wrong PINs lock the address for 10 minutes, and a correct PIN is refused during the lock", async () => {
    const env = { LIMITER: fakeLimiter().LIMITER, ADMIN_PIN: PIN, DB: {} };
    for (let i = 0; i < 5; i++) expect((await unlock(env, "0000")).status).toBe(403);
    expect((await unlock(env, "0000")).status).toBe(429);
    expect((await unlock(env, PIN)).status).toBe(429);
  });

  it("correct PINs are never counted: six correct unlocks in a row all succeed", async () => {
    const env = { LIMITER: fakeLimiter().LIMITER, ADMIN_PIN: PIN, DB: {} };
    for (let i = 0; i < 6; i++) expect((await unlock(env, PIN)).status).toBe(200);
  });

  it("a correct PIN after four wrong ones still succeeds (the fifth attempt is not yet a lock)", async () => {
    const env = { LIMITER: fakeLimiter().LIMITER, ADMIN_PIN: PIN, DB: {} };
    for (let i = 0; i < 4; i++) expect((await unlock(env, "0000")).status).toBe(403);
    expect((await unlock(env, PIN)).status).toBe(200);
  });
});
