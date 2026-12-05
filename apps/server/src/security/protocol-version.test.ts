// OPS-003: a client newer than the Worker is refused with upgrade_required; the health check reports the protocol.
import { describe, expect, it } from "vitest";
import { PROTOCOL_VERSION } from "@pingo/shared";
import worker from "../index";
import { d1, openDb } from "./sqlite-d1";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const files = readdirSync(fileURLToPath(new URL("../../migrations", import.meta.url))).filter((f) => f.endsWith(".sql")).sort();
const env = () => ({ DB: d1(openDb(files)) }) as never;

describe("WebSocket protocol version (OPS-003)", () => {
  it("refuses a client newer than the Worker with 426 upgrade_required", async () => {
    const res = await worker.fetch(new Request(`https://pingoapp.me/ws/ABCD?v=${PROTOCOL_VERSION + 1}`), env());
    expect(res.status).toBe(426);
    expect(await res.json()).toEqual({ error: "upgrade_required", protocol: PROTOCOL_VERSION });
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
