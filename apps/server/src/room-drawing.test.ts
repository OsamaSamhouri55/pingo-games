import { describe, expect, it, beforeEach } from "vitest";
import { createRng } from "@pingo/engine";
import { act, setup, type DrawState } from "@pingo/game-drawing";
import { Room } from "./room";
import { readdirSync } from "node:fs";
import { openDb, d1 } from "./security/sqlite-d1";

// The real migrations on SQLite, behind a D1-shaped adapter.
function migratedDb() {
  const files = readdirSync(new URL("../migrations", import.meta.url)).filter((f) => f.endsWith(".sql")).sort();
  return { DB: d1(openDb(files)) };
}

// PERF-004: during a drawing, a socket gets only the new strokes; after an undo it gets the whole drawing again.
const players = [{ id: "a", name: "A" }, { id: "b", name: "B" }, { id: "c", name: "C" }];
function fakeSocket(att: unknown, frames: unknown[]) {
  let current = att;
  return {
    readyState: 1,
    send: (s: string) => frames.push(JSON.parse(s)),
    serializeAttachment: (a: unknown) => { current = a; },
    deserializeAttachment: () => current,
  };
}

describe("drawing frames from the room (PERF-004)", () => {
  beforeEach(() => {
    (globalThis as { WebSocketRequestResponsePair?: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("sends the new stroke only, then the whole drawing after an undo", async () => {
    const { DB } = migratedDb();
    const frames: unknown[] = [];
    // The TV is the room's host screen (LEAD-001): only the host screen gets the game view.
    const screen = fakeSocket({ playerId: null, screen: true, screenToken: "tv" }, frames);
    const storage = new Map<string, unknown>();
    const state = {
      storage: {
        get: async (k: string) => storage.get(k),
        put: async (k: string | Record<string, unknown>, v?: unknown) => {
          if (typeof k === "string") storage.set(k, v); else for (const [a, b] of Object.entries(k)) storage.set(a, b);
        },
        delete: async (k: string) => storage.delete(k),
        deleteAll: async () => storage.clear(),
        setAlarm: async () => {},
        getAlarm: async () => null,
      },
      waitUntil: () => {}, getWebSockets: () => [screen],
      setWebSocketAutoResponse: () => {},
    };
    const room = new Room(state as never, { DB }) as unknown as {
      broadcast: () => Promise<void>; saveGame: (g: unknown) => Promise<void>; roomCode: string;
    };
    room.roomCode = "ABCD";
    (await (room as unknown as { load: () => Promise<{ hostId: string | null }> }).load()).hostId = "tv";
    const r = setup({ players, config: { rounds: 1, seconds: 60, hint: true }, rng: createRng(7), now: 0 });
    if (!r.ok) throw new Error("setup");
    let s: DrawState = r.state;
    const drawer = s.order[s.turnIndex];

    await room.saveGame({ id: "drawing", state: s });
    await room.broadcast();
    const first = frames.filter((f: any) => f.type === "game").pop() as { view: { strokes: unknown[] }; strokeDelta?: unknown };
    expect(first.strokeDelta).toBeUndefined();
    expect(first.view.strokes).toEqual([]);

    frames.length = 0;
    s = act({ state: s, actorId: drawer, isHost: false, action: "stroke", payload: { points: [[0.1, 0.1], [0.2, 0.2]], color: "ink" }, now: 1000 })!;
    await room.saveGame({ id: "drawing", state: s });
    await room.broadcast();
    const delta = frames.filter((f: any) => f.type === "game").pop() as { view: { strokes: unknown[] }; strokeDelta: { strokes: unknown[] } };
    expect(delta.strokeDelta.strokes).toHaveLength(1);
    expect(delta.view.strokes).toEqual([]);

    frames.length = 0;
    s = act({ state: s, actorId: drawer, isHost: false, action: "undo", payload: {}, now: 1000 })!;
    await room.saveGame({ id: "drawing", state: s });
    await room.broadcast();
    const afterUndo = frames.filter((f: any) => f.type === "game").pop() as { view: { strokes: unknown[] }; strokeDelta?: unknown };
    expect(afterUndo.strokeDelta).toBeUndefined();
    expect(afterUndo.view.strokes).toEqual([]);
  });
});
