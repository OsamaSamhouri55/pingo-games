// OPS-012: the health check also asks a Room Durable Object, and reports each check by name.
import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import worker from "../index";
import { Room } from "../room";
import { d1, openDb } from "./sqlite-d1";

const MIGRATIONS = readdirSync(new URL("../../migrations", import.meta.url)).filter((f) => f.endsWith(".sql")).sort();
const fresh = () => d1(openDb(MIGRATIONS));
// A Room namespace whose health answer is ok, or throws when `down` is set.
const roomNs = (down = false) => ({
  idFromName: (name: string) => name,
  get: () => ({
    fetch: async () => {
      if (down) throw new Error("room unavailable");
      return Response.json({ ok: true });
    },
  }),
});

describe("OPS-012: health checks D1 and a Room", () => {
  it("200 with both checks ok when D1 and the Room answer", async () => {
    const res = await worker.fetch(new Request("https://pingo.test/api/health"), { DB: fresh(), ROOM: roomNs(), RELEASE: "test-1" } as never);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; checks: { d1: string; room: string } };
    expect(body.ok).toBe(true);
    expect(body.checks).toEqual({ d1: "ok", room: "ok" });
  });

  it("503 and checks.room fail when the Room does not answer, with D1 still ok", async () => {
    const res = await worker.fetch(new Request("https://pingo.test/api/health"), { DB: fresh(), ROOM: roomNs(true) } as never);
    expect(res.status).toBe(503);
    const body = (await res.json()) as { ok: boolean; checks: { d1: string; room: string } };
    expect(body.ok).toBe(false);
    expect(body.checks).toEqual({ d1: "ok", room: "fail" });
  });

  it("503 and checks.d1 fail when D1 is down, with the Room ok", async () => {
    const broken = { prepare() { throw new Error("D1 unavailable"); } } as never;
    const res = await worker.fetch(new Request("https://pingo.test/api/health"), { DB: broken, ROOM: roomNs() } as never);
    expect(res.status).toBe(503);
    const body = (await res.json()) as { ok: boolean; checks: { d1: string; room: string } };
    expect(body.checks).toEqual({ d1: "fail", room: "ok" });
  });

  it("the Room's health answer does not touch its storage", async () => {
    // The Room answers /health before loading anything, so a health check never wakes or writes a room.
    (globalThis as any).WebSocketRequestResponsePair ??= class {
      constructor(public req: string, public res: string) {}
    };
    const state = {
      setWebSocketAutoResponse() {},
      storage: { get() { throw new Error("storage touched"); }, put() { throw new Error("storage touched"); } },
      waitUntil: () => {}, getWebSockets: () => [],
    };
    const room = new Room(state as never, { DB: fresh() as never } as never);
    const res = await room.fetch(new Request("https://room/health"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });
});
