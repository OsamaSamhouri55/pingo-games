// ARCH-004: a socket that has not joined (and is not a screen) must get no game view. Screens get the host view.
import { beforeAll, describe, expect, it } from "vitest";
import { Room } from "../room";
import { REGISTRY } from "../games";
import { createRng } from "@pingo/engine";

const players = ["p0", "p1", "p2", "p3", "p4"].map((id, i) => ({ id, name: `P${i}` }));

function roomWithRunningGame() {
  const store = new Map<string, unknown>();
  const setup = REGISTRY.secretHitler.setup({ players, config: {}, rng: createRng(3), now: 0, seen: new Set() });
  if (!setup.ok) throw new Error(setup.error);
  store.set("game", setup.game);
  store.set("lobby", { roomCode: "ABCD", hostId: "p0", players: players.map((p, i) => ({ playerId: p.id, name: p.name, seat: i, connected: true, remote: false })) });
  const state = { storage: { get: async (k: string) => store.get(k), put: async () => {}, delete: async () => {}, deleteAll: async () => {} },
    waitUntil: () => {}, getWebSockets: () => [], acceptWebSocket: () => {}, setWebSocketAutoResponse: () => {} };
  const room = new Room(state as never, { DB: {} as never });
  (room as unknown as { roomCode: string }).roomCode = "ABCD";
  return room;
}

describe("unseated sockets (ARCH-004)", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("a signed-in socket that has not joined gets no game view", async () => {
    const room = roomWithRunningGame();
    const game = await (room as unknown as { loadGame: () => Promise<unknown> }).loadGame();
    const view = (room as unknown as { viewFor: (g: unknown, a: unknown) => unknown }).viewFor(game, { playerId: null, screen: false, userId: "stranger" });
    expect(view).toBeNull();
  });

  it("a guest socket that has not joined gets no game view", async () => {
    const room = roomWithRunningGame();
    const game = await (room as unknown as { loadGame: () => Promise<unknown> }).loadGame();
    const view = (room as unknown as { viewFor: (g: unknown, a: unknown) => unknown }).viewFor(game, { playerId: null, screen: false, userId: null });
    expect(view).toBeNull();
  });

  it("a TV screen still gets the host view", async () => {
    const room = roomWithRunningGame();
    const game = await (room as unknown as { loadGame: () => Promise<unknown> }).loadGame();
    // The host token is "tv": only the screen holding it gets the host view (LEAD-001).
    const view = (room as unknown as { viewFor: (g: unknown, a: unknown, h: unknown) => unknown }).viewFor(game, { playerId: null, screen: true, userId: null, screenToken: "tv" }, "tv");
    expect(view).not.toBeNull();
  });
});
