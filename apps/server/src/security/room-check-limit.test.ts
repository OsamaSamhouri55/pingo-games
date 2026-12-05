// SEC-007: a signed-in account can check at most 30 room codes a minute; then it is refused until the minute passes.
import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import worker from "../index";
import { hashToken } from "../auth";
import { d1, openDb } from "./sqlite-d1";
import { fakeLimiter } from "./limiter-fake";

const files = readdirSync(fileURLToPath(new URL("../../migrations", import.meta.url))).filter((f) => f.endsWith(".sql")).sort();

describe("room code checks are limited per account (SEC-007)", () => {
  it("the 31st check in a minute is refused", async () => {
    const db = openDb(files);
    const token = "a".repeat(64);
    db.exec("INSERT INTO users (id, display_name) VALUES ('u1', 'Ali')");
    db.exec(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ('${await hashToken(token)}', 'u1', ${Math.floor(Date.now() / 1000) + 3600})`);
    const env = {
      DB: d1(db),
      LIMITER: fakeLimiter().LIMITER,
      ROOM: { idFromName: (n: string) => n, get: () => ({ fetch: async () => Response.json({ exists: false }) }) },
    };
    const statuses: number[] = [];
    for (let i = 0; i < 31; i++) {
      const res = await worker.fetch(new Request("https://pingoapp.me/api/rooms/ABCD", { headers: { cookie: `pingo_session=${token}` } }), env as never);
      statuses.push(res.status);
    }
    expect(statuses.slice(0, 30).every((s) => s === 200)).toBe(true);
    expect(statuses[30]).toBe(429);
  });
});
