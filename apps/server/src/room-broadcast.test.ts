import { describe, expect, it, beforeEach, vi } from "vitest";
import { createLobby, joinLobby } from "@pingo/engine";
import { Room } from "./room";

// PERF-013: one broadcast serialises the lobby once, not once per socket. Each socket still gets its own view.
function setup(sockets: number, proto?: number) {
  let lobby = createLobby("ABCD");
  for (let i = 0; i < sockets - 1; i++) {
    const r = joinLobby(lobby, `00000000-0000-4000-8000-00000000000${i}`, `P${i}`);
    if (r.ok) lobby = r.lobby;
  }
  const data = new Map<string, unknown>([["lobby", lobby]]);
  const sent: { att: unknown; frames: string[] }[] = [];
  const wss = Array.from({ length: sockets }, (_, i) => {
    const base = i === 0 ? { playerId: null, screen: true } : { playerId: `00000000-0000-4000-8000-00000000000${i - 1}`, screen: false };
    const att = proto === undefined ? base : { ...base, proto };
    const frames: string[] = [];
    sent.push({ att, frames });
    return { readyState: 1, send: (s: string) => frames.push(s), deserializeAttachment: () => att };
  });
  const state = {
    storage: {
      get: async (k: string) => data.get(k),
      put: async (k: string | Record<string, unknown>, v?: unknown) => {
        if (typeof k === "string") data.set(k, v); else for (const [a, b] of Object.entries(k)) data.set(a, b);
      },
      delete: async (k: string) => data.delete(k),
      deleteAll: async () => data.clear(),
    },
    waitUntil: () => {}, getWebSockets: () => wss,
    setWebSocketAutoResponse: () => {},
  };
  const room = new Room(state as never, { DB: {} as D1Database }) as unknown as { broadcast: () => Promise<void>; roomCode: string };
  room.roomCode = "ABCD";
  return { room, sent };
}

describe("room broadcast (PERF-013)", () => {
  beforeEach(() => {
    (globalThis as { WebSocketRequestResponsePair?: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("serialises the lobby once per broadcast, not once per socket", async () => {
    const { room } = setup(8);
    const real = JSON.stringify;
    const spy = vi.spyOn(JSON, "stringify");
    try {
      await room.broadcast();
      const lobbyCalls = spy.mock.calls.filter(([v]) => typeof v === "object" && v !== null && (v as { type?: string }).type === "lobby");
      expect(lobbyCalls).toHaveLength(1);
    } finally {
      spy.mockRestore();
      expect(real).toBe(JSON.stringify);
    }
  });

  it("protocol 2: the room part is serialised once per host id, not once per socket (PERF-013)", async () => {
    const { room, sent } = setup(8, 2);
    const spy = vi.spyOn(JSON, "stringify");
    try {
      await room.broadcast();
      const roomCalls = spy.mock.calls.filter(([v]) => typeof v === "object" && v !== null && (v as { type?: string }).type === "room");
      expect(roomCalls).toHaveLength(1);
    } finally {
      spy.mockRestore();
    }
    // Every socket still gets a complete room message with its own view.
    for (const s of sent) {
      const msg = JSON.parse(s.frames[0]);
      expect(msg.type).toBe("room");
      expect(msg.roomCode).toBe("ABCD");
      expect(Array.isArray(msg.players)).toBe(true);
      expect("view" in msg).toBe(true);
    }
  });

  it("every socket still gets the same lobby and its own game view", async () => {
    const { room, sent } = setup(4);
    await room.broadcast();
    const lobbies = sent.map((s) => s.frames.find((f) => f.includes('"type":"lobby"')));
    expect(new Set(lobbies).size).toBe(1);
    for (const s of sent) {
      const game = s.frames.map((f) => JSON.parse(f)).find((m) => m.type === "game");
      expect(game).toBeDefined();
    }
  });
});
