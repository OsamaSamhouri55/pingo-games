// SEC-021: the owner PIN must be at least 10 characters, and failed PINs from all addresses together have a global
// limit above the per-address one, so a PIN cannot be guessed by rotating addresses.
import { describe, expect, it } from "vitest";
import { fakeLimiter } from "./limiter-fake";
import { handleAccount } from "../accounts";

const PIN = "owner-pin-2026"; // 14 characters
const ip = (n: number) => `203.0.113.${n}`;

function unlock(env: unknown, pin: string, address: string) {
  const request = new Request("https://pingo.test/api/admin/unlock", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": address },
    body: JSON.stringify({ username: "someone", pin }),
  });
  return handleAccount(request, env as never, new URL(request.url)) as Promise<Response>;
}

describe("owner PIN length (SEC-021)", () => {
  it("refuses to unlock while the configured PIN is shorter than 10 characters", async () => {
    const env = { LIMITER: fakeLimiter().LIMITER, ADMIN_PIN: "4321", DB: {} };
    const res = await unlock(env, "4321", ip(1));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "admin_pin_too_short" });
  });

  it("accepts a PIN of exactly 10 characters", async () => {
    const env = { LIMITER: fakeLimiter().LIMITER, ADMIN_PIN: "0123456789", DB: {} };
    expect((await unlock(env, "0123456789", ip(1))).status).not.toBe(503);
  });
});

describe("global failed-PIN limit (SEC-021)", () => {
  it("after fifty wrong PINs from fifty addresses, a fresh address with the right PIN is refused", async () => {
    const env = { LIMITER: fakeLimiter().LIMITER, ADMIN_PIN: PIN, DB: {} };
    // Each address stays under its own limit (5 per 10 minutes), so only the global counter can stop this.
    for (let i = 1; i <= 50; i++) expect((await unlock(env, "0000", ip(i))).status).toBe(403);
    // The 51st wrong PIN is the first over the limit; after it, the right PIN from anywhere is refused.
    expect((await unlock(env, "0000", ip(51))).status).toBe(429);
    expect((await unlock(env, PIN, ip(200))).status).toBe(429);
  });

  it("correct PINs are never counted toward the global limit", async () => {
    const env = { LIMITER: fakeLimiter().LIMITER, ADMIN_PIN: PIN, DB: {} };
    for (let i = 1; i <= 60; i++) expect((await unlock(env, PIN, ip(i))).status).toBe(200);
  });
});
