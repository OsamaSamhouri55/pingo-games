import { describe, expect, it, beforeEach, vi } from "vitest";
import { Room } from "./room";

// PERF-015: saving an unfinished game must not delete the "finished" flag on every action.
// The flag only needs clearing when a new game starts after a finished one.
type Store = Map<string, unknown>;
function fakeState() {
  const data: Store = new Map();
  const storage = {
    data,
    get: vi.fn(async (k: string) => data.get(k)),
    put: vi.fn(async (k: string | Record<string, unknown>, v?: unknown) => {
      if (typeof k === "string") data.set(k, v);
      else for (const [kk, vv] of Object.entries(k)) data.set(kk, vv);
    }),
    delete: vi.fn(async (k: string) => data.delete(k)),
    deleteAll: vi.fn(async () => data.clear()),
  };
  return {
    storage,
    getWebSockets: () => [] as WebSocket[],
    setWebSocketAutoResponse: () => {},
  };
}

const active = (turn: number) => ({ id: "drawing" as const, state: { done: false, turn } as never });
const finished = { id: "drawing" as const, state: { done: true } as never };

describe("room storage writes (PERF-015)", () => {
  beforeEach(() => {
    (globalThis as { WebSocketRequestResponsePair?: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("does not delete the finished flag on each action of an unfinished game", async () => {
    const state = fakeState();
    const room = new Room(state as never, { DB: {} as D1Database }) as unknown as { saveGame: (g: unknown) => Promise<void> };
    for (let i = 0; i < 10; i++) await room.saveGame(active(i));
    expect(state.storage.delete.mock.calls.filter((c) => c[0] === "finished")).toHaveLength(0);
  });

  it("clears the finished flag when a new game starts after a finished one", async () => {
    const state = fakeState();
    const room = new Room(state as never, { DB: {} as D1Database }) as unknown as { saveGame: (g: unknown) => Promise<void> };
    await room.saveGame(finished);
    state.storage.data.set("finished", true);
    await room.saveGame(active(0));
    expect(state.storage.delete).toHaveBeenCalledWith("finished");
  });
});
