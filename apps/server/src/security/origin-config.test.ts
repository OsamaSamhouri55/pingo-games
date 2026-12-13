// ARCH-040: the allowed socket origin comes only from PUBLIC_ORIGIN. The production domain is not a fallback, so a
// Worker without PUBLIC_ORIGIN, or one with a different PUBLIC_ORIGIN, refuses sockets from the production origin.
import { describe, expect, it } from "vitest";
import worker from "../index";
import { d1, openDb } from "./sqlite-d1";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const files = readdirSync(fileURLToPath(new URL("../../migrations", import.meta.url))).filter((f) => f.endsWith(".sql")).sort();

function socket(origin: string, publicOrigin?: string) {
  let roomCalls = 0;
  const room = {
    idFromName: (name: string) => name,
    get: () => ({ fetch: async () => { roomCalls++; return new Response("room"); } }),
  };
  const env = { DB: d1(openDb(files)), ROOM: room, ...(publicOrigin === undefined ? {} : { PUBLIC_ORIGIN: publicOrigin }) } as never;
  const request = new Request("https://worker.example.test/ws/ABCD?v=2", { headers: { origin } });
  return { res: worker.fetch(request, env), roomCalls: () => roomCalls };
}

describe("the socket origin comes from PUBLIC_ORIGIN only (ARCH-040)", () => {
  it("without PUBLIC_ORIGIN, the production origin is refused and the room is never reached", async () => {
    const s = socket("https://pingoapp.me");
    expect((await s.res).status).toBe(403);
    expect(s.roomCalls()).toBe(0);
  });

  it("with a different PUBLIC_ORIGIN (staging), the production origin is refused", async () => {
    const s = socket("https://pingoapp.me", "https://staging.example.test");
    expect((await s.res).status).toBe(403);
    expect(s.roomCalls()).toBe(0);
  });

  it("with PUBLIC_ORIGIN set, that origin is allowed through to the room", async () => {
    const s = socket("https://staging.example.test", "https://staging.example.test");
    expect((await s.res).status).not.toBe(403);
    expect(s.roomCalls()).toBe(1);
  });
});
