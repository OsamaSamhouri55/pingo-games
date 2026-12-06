// QA-015: a signed-out guest can check a room code (join by typed code). Checks are limited per address (30 a minute), so codes cannot be tried quickly.
import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import worker from "../index";
import { d1, openDb } from "./sqlite-d1";
import { fakeLimiter } from "./limiter-fake";

const files = readdirSync(fileURLToPath(new URL("../../migrations", import.meta.url))).filter((f) => f.endsWith(".sql")).sort();

function makeEnv() {
  const db = openDb(files);
  return {
    DB: d1(db),
    LIMITER: fakeLimiter().LIMITER,
    ROOM: { idFromName: (n: string) => n, get: () => ({ fetch: async () => Response.json({ exists: true }) }) },
  };
}

const check = (env: ReturnType<typeof makeEnv>, ip: string) =>
  worker.fetch(new Request("https://pingoapp.me/api/rooms/ABCD", { headers: { "cf-connecting-ip": ip } }), env as never);

describe("signed-out room code checks (QA-015)", () => {
  it("a signed-out guest can check a code and gets the room's answer", async () => {
    const env = makeEnv();
    const res = await check(env, "198.51.100.7");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ exists: true });
  });

  it("the 31st signed-out check from one address in a minute is refused", async () => {
    const env = makeEnv();
    const statuses: number[] = [];
    for (let i = 0; i < 31; i++) statuses.push((await check(env, "198.51.100.8")).status);
    expect(statuses.slice(0, 30).every((s) => s === 200)).toBe(true);
    expect(statuses[30]).toBe(429);
  });

  it("another address is not held up by the first address's checks", async () => {
    const env = makeEnv();
    for (let i = 0; i < 31; i++) await check(env, "198.51.100.9");
    expect((await check(env, "198.51.100.10")).status).toBe(200);
  });
});
