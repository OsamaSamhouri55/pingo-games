// ARCH-026: a public room starts only games whose licence allows it. Private rooms start any game.
import { beforeAll, describe, expect, it } from "vitest";
import { START_GAME_IDS, GAME_MANIFEST } from "@pingo/shared";
import { Room } from "../room";

describe("game licence gate (ARCH-026)", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });
  it("every startable game has a manifest entry, and secret hitler is not public", () => {
    for (const id of START_GAME_IDS) expect(GAME_MANIFEST[id]).toBeDefined();
    expect(GAME_MANIFEST.secretHitler.publicAllowed).toBe(false);
  });
  it("a public room refuses a game that is not publicAllowed", async () => {
    const store = new Map<string, unknown>([["lobby", { roomCode: "ABCD", hostId: "tv", visibility: "public", players: [{ playerId: "tv", name: "TV", seat: 0, connected: true, remote: false }] }]]);
    const sent: { type: string; message?: string }[] = [];
    const ws = { readyState: 1, attachment: { playerId: "tv", screen: true, userId: null, screenToken: "tv" } as unknown, send: (s: string) => sent.push(JSON.parse(s)), close() {}, serializeAttachment(a: unknown) { this.attachment = a; }, deserializeAttachment() { return this.attachment; } };
    const state = { storage: { get: async (k: string) => store.get(k), put: async (o: Record<string, unknown> | string, v?: unknown) => { if (typeof o === "string") store.set(o, v); else for (const [k, val] of Object.entries(o)) store.set(k, val); }, delete: async () => {}, deleteAll: async () => {}, setAlarm: async () => {}, deleteAlarm: async () => {} }, waitUntil: () => {}, getWebSockets: () => [ws], acceptWebSocket: () => {}, setWebSocketAutoResponse: () => {} };
    const room = new Room(state as never, { DB: { prepare: () => ({ bind: () => ({ all: async () => ({ results: [] }), first: async () => null, run: async () => ({}) }), all: async () => ({ results: [] }), run: async () => ({}) }), batch: async () => [] } as never });
    (room as unknown as { roomCode: string }).roomCode = "ABCD";
    await room.webSocketMessage(ws as never, JSON.stringify({ type: "start", game: "secretHitler", config: {} }));
    expect(sent.some((m) => m.message === "game_not_public")).toBe(true);
  });
});
