// ARCH-024: a Letters move checks words against the public word file. If the file cannot be fetched, the move is refused
// with dictionary_unavailable (not accepted without a check). Other games do not fetch it.
import { beforeEach, describe, expect, it } from "vitest";
import { Room } from "../room";
import { REGISTRY } from "../games";
import { createRng } from "@pingo/engine";

const players = ["p0", "p1"].map((id, i) => ({ id, name: `P${i}` }));

function roomWithLetters() {
  const store = new Map<string, unknown>();
  const setup = REGISTRY.letters.setup({ players, config: {}, rng: createRng(4), now: 0, seen: new Set() });
  if (!setup.ok) throw new Error(setup.error);
  store.set("game", setup.game);
  store.set("lobby", { roomCode: "ABCD", hostId: "p0", players: players.map((p, i) => ({ playerId: p.id, name: p.name, seat: i, connected: true, remote: false })) });
  const sent: unknown[] = [];
  const sockets: unknown[] = [];
  const ws = { readyState: 1, attachment: { playerId: "p0", screen: false, userId: null } as unknown, send: (s: string) => sent.push(JSON.parse(s)), close() {}, serializeAttachment(a: unknown) { this.attachment = a; }, deserializeAttachment() { return this.attachment; } };
  sockets.push(ws);
  const state = {
    storage: { get: async (k: string) => store.get(k), put: async (o: Record<string, unknown> | string, v?: unknown) => { if (typeof o === "string") store.set(o, v); else for (const [k, val] of Object.entries(o)) store.set(k, val); }, delete: async (k: string) => store.delete(k), deleteAll: async () => store.clear(), setAlarm: async () => {}, deleteAlarm: async () => {} },
    waitUntil: () => {}, getWebSockets: () => sockets as never[], acceptWebSocket: () => {}, setWebSocketAutoResponse: () => {},
  };
  const room = new Room(state as never, { DB: { prepare: () => ({ bind: () => ({ all: async () => ({ results: [] }), first: async () => null, run: async () => ({}) }), all: async () => ({ results: [] }), run: async () => ({}) }), batch: async () => [] } as never, PUBLIC_ORIGIN: "https://example.test" } as never);
  (room as unknown as { roomCode: string }).roomCode = "ABCD";
  return { room, ws, sent };
}

describe("Letters checks words against the public word file (ARCH-024)", () => {
  beforeEach(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("a Letters move is refused with dictionary_unavailable when the word file cannot be fetched", async () => {
    globalThis.fetch = (async () => new Response("nope", { status: 500 })) as typeof fetch;
    const { room, ws, sent } = roomWithLetters();
    await room.webSocketMessage(ws as never, JSON.stringify({ type: "action", action: "pass", payload: {} }));
    expect(sent.some((m) => (m as { message?: string }).message === "dictionary_unavailable")).toBe(true);
  });

  it("with the file available, the move is not refused for that reason", async () => {
    const { readFileSync } = await import("node:fs");
    const { fileURLToPath } = await import("node:url");
    const text = readFileSync(fileURLToPath(new URL("../../../web/public/dictionary.txt", import.meta.url)), "utf8");
    globalThis.fetch = (async () => new Response(text, { status: 200 })) as typeof fetch;
    const { room, ws, sent } = roomWithLetters();
    await room.webSocketMessage(ws as never, JSON.stringify({ type: "action", action: "pass", payload: {} }));
    expect(sent.some((m) => (m as { message?: string }).message === "dictionary_unavailable")).toBe(false);
  });
});
