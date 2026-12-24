// ARCH-020: a round's timer ends on the server when its deadline passes, even if no client reports it.
import { beforeAll, describe, expect, it } from "vitest";
import { Room } from "../room";
import { REGISTRY } from "../games";
import { createRng } from "@pingo/engine";

const players = ["p0", "p1", "p2", "p3"].map((id, i) => ({ id, name: `P${i}` }));

function roomWith(game: unknown, lobbyPlayers = players) {
  const store = new Map<string, unknown>();
  const alarms: number[] = [];
  let deleted = 0;
  store.set("game", game);
  store.set("lobby", { roomCode: "ABCD", hostId: "p0", players: lobbyPlayers.map((p, i) => ({ playerId: p.id, name: p.name, seat: i, connected: true, remote: false })) });
  const state = {
    storage: {
      get: async (k: string) => store.get(k),
      put: async (o: Record<string, unknown> | string, v?: unknown) => {
        if (typeof o === "string") store.set(o, v);
        else for (const [k, val] of Object.entries(o)) store.set(k, val);
      },
      delete: async (k: string) => store.delete(k),
      deleteAll: async () => store.clear(),
      setAlarm: async (t: number) => { alarms.push(t); },
      deleteAlarm: async () => { deleted++; },
    },
    waitUntil: () => {}, getWebSockets: () => [],
    acceptWebSocket: () => {},
    setWebSocketAutoResponse: () => {},
  };
  const room = new Room(state as never, { DB: { prepare: () => ({ bind: () => ({ all: async () => ({ results: [] }), first: async () => null, run: async () => ({}) }), all: async () => ({ results: [] }), run: async () => ({}) }), batch: async () => [] } as never });
  (room as unknown as { roomCode: string }).roomCode = "ABCD";
  return { room, store, alarms, deleted: () => deleted };
}

describe("round timers run on the server (ARCH-020)", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("a saved game with a running timer schedules an alarm at its deadline", async () => {
    const r = REGISTRY.letters.setup({ players, config: {}, rng: createRng(3), now: 1000, seen: new Set() });
    if (!r.ok) throw new Error(r.error);
    const { room, alarms } = roomWith(undefined);
    await (room as unknown as { saveGame: (g: unknown) => Promise<void> }).saveGame(r.game);
    expect(alarms.length).toBe(1);
    expect(alarms[0]).toBe((r.game.state as { endsAt: number }).endsAt);
  });

  it("when the alarm fires after the deadline, the round ends without any client message", async () => {
    const r = REGISTRY.letters.setup({ players, config: {}, rng: createRng(3), now: 0, seen: new Set() });
    if (!r.ok) throw new Error(r.error);
    (r.game.state as { endsAt: number }).endsAt = Date.now() - 5000; // the deadline has passed
    const before = JSON.stringify(r.game.state);
    const { room, store } = roomWith(r.game);
    await (room as unknown as { alarm: () => Promise<void> }).alarm();
    expect(JSON.stringify(store.get("game"))).not.toBe(before);
  });

  it("an alarm before the deadline changes nothing and schedules the same deadline again", async () => {
    const r = REGISTRY.letters.setup({ players, config: {}, rng: createRng(3), now: Date.now(), seen: new Set() });
    if (!r.ok) throw new Error(r.error);
    const { room, store, alarms } = roomWith(r.game);
    const before = JSON.stringify(store.get("game"));
    await (room as unknown as { alarm: () => Promise<void> }).alarm();
    expect(JSON.stringify(store.get("game"))).toBe(before);
    expect(alarms[alarms.length - 1]).toBe((r.game.state as { endsAt: number }).endsAt);
  });
});
