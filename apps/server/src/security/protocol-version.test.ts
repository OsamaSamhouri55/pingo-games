// OPS-003/OPS-005: a client newer than the Worker is passed to the room with its version, and the room refuses it
// with a close code a browser can read (4426). The health check reports the protocol.
import { describe, expect, it } from "vitest";
import { PROTOCOL_VERSION } from "@pingo/shared";
import worker from "../index";
import { d1, openDb } from "./sqlite-d1";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const files = readdirSync(fileURLToPath(new URL("../../migrations", import.meta.url))).filter((f) => f.endsWith(".sql")).sort();
const env = () => ({ DB: d1(openDb(files)) }) as never;

describe("WebSocket protocol version (OPS-003)", () => {
  it("passes a client newer than the Worker to the room, so the room can refuse it with 4426 (OPS-005)", async () => {
    let forwardedProto: string | null = null;
    const room = {
      idFromName: (name: string) => name,
      get: () => ({ fetch: async (req: Request) => { forwardedProto = req.headers.get("x-protocol"); return new Response("room"); } }),
    };
    const res = await worker.fetch(new Request(`https://pingoapp.me/ws/ABCD?v=${PROTOCOL_VERSION + 1}`), { ...(env() as object), ROOM: room } as never);
    expect(res.status).not.toBe(426);
    expect(forwardedProto).toBe(String(PROTOCOL_VERSION + 1));
  });

  it("does not refuse the current version or a client that sends none", async () => {
    const current = await worker.fetch(new Request(`https://pingoapp.me/ws/ABCD?v=${PROTOCOL_VERSION}`), { DB: {} } as never).catch(() => null);
    const none = await worker.fetch(new Request("https://pingoapp.me/ws/ABCD"), { DB: {} } as never).catch(() => null);
    expect(current?.status).not.toBe(426);
    expect(none?.status).not.toBe(426);
  });

  it("the health check reports the protocol version", async () => {
    const res = await worker.fetch(new Request("https://pingoapp.me/api/health"), env());
    expect(((await res.json()) as { protocol: number }).protocol).toBe(PROTOCOL_VERSION);
  });
});
