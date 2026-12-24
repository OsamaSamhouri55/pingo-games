// ARCH-003: a game id with no view must fail closed (no view), not get another game's view.
// ARCH-005: a finished game is written once, even when a write fails and is retried.
import { beforeAll, describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { Room } from "./room";
import { REGISTRY } from "./games";

class FakeSocket {
  readyState = 1;
  attachment: unknown = null;
  sent: unknown[] = [];
  serializeAttachment(a: unknown) { this.attachment = a; }
  deserializeAttachment() { return this.attachment; }
  send(s: string) { this.sent.push(JSON.parse(s)); }
  close() {}
}

function makeRoom(opts: { store?: Map<string, unknown>; failFirstSavedGame?: boolean } = {}) {
  const store = opts.store ?? new Map<string, unknown>();
  const alarms: (number | null)[] = []; // every setAlarm (a time) and deleteAlarm (null), in order
  const sockets: FakeSocket[] = [];
  const writes: { sql: string }[] = [];
  let failures = opts.failFirstSavedGame ? 1 : 0;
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
      deleteAlarm: async () => { alarms.push(null); },
    },
    waitUntil: () => {}, getWebSockets: () => sockets,
    acceptWebSocket: () => {},
    setWebSocketAutoResponse: () => {},
  };
  const DB = {
    prepare: (sql: string) => {
      let args: unknown[] = [];
      const stmt = {
        bind(...a: unknown[]) { args = a; return stmt; },
        async all() {
          if (sql.includes("FROM users")) return { results: [{ id: "u1" }] };
          return { results: [] };
        },
        async first() { return null; },
        async run() {
          if (sql.startsWith("INSERT INTO saved_games") && failures > 0) { failures--; throw new Error("D1 unavailable"); }
          writes.push({ sql }); // only writes that succeed
          return {};
        },
      };
      void args;
      return stmt;
    },
    batch: async (stmts: { run: () => Promise<unknown> }[]) => { for (const s of stmts) await s.run(); return []; },
  };
  const room = new Room(state as never, { DB: DB as never });
  (room as unknown as { roomCode: string }).roomCode = "ABCD";
  return { room, store, sockets, writes, alarms };
}

// A real charades game, set up by the game and then ended, so the host view can be built from it.
const finishedCharades = () => {
  const r = REGISTRY.charades.setup({
    players: [{ id: "u1", name: "Ali" }, { id: "u2", name: "Bo" }, { id: "u3", name: "Cy" }, { id: "u4", name: "Di" }],
    config: { rounds: 1, seconds: 60 }, rng: createRng(1), now: 0, seen: new Set(),
  });
  if (!r.ok) throw new Error(r.error);
  return { ...r.game, state: { ...(r.game.state as object), done: true } };
};
const lobbyWithOnePlayer = () => ({
  roomCode: "ABCD", hostId: null, players: [{ playerId: "u1", name: "Ali", seat: 0, connected: true, remote: false }],
});

describe("ARCH-003: a game with no view fails closed", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("an unknown game id gives no view (not another game's view)", () => {
    const { room } = makeRoom();
    const view = (room as unknown as { viewFor: (g: unknown, a: unknown) => unknown }).viewFor(
      { id: "unknownGame", state: {} },
      { playerId: "u1", screen: false, userId: null },
    );
    expect(view).toBeNull();
  });
});

describe("ARCH-019: the finished game is written on the state change, not on a read", () => {
  it("a broadcast does not write the finished game to D1", async () => {
    const store = new Map<string, unknown>([["lobby", lobbyWithOnePlayer()], ["game", finishedCharades()]]);
    const { room, writes, store: s } = makeRoom({ store });
    (room as unknown as { viewFor: () => unknown }).viewFor = () => ({}); // the view is not under test
    await (room as unknown as { broadcast: () => Promise<void> }).broadcast();
    expect(writes.filter((w) => w.sql.startsWith("INSERT INTO saved_games")).length).toBe(0);
    expect(s.get("finished")).not.toBe(true);
  });
});

describe("ARCH-005 + ARCH-019: a failed finish write is retried by the room's alarm, written once", () => {
  it("the failed write leaves a pending flag and a retry alarm; the alarm writes the row exactly once", async () => {
    const store = new Map<string, unknown>([["lobby", lobbyWithOnePlayer()]]);
    const { room, writes, store: s, alarms } = makeRoom({ store, failFirstSavedGame: true });
    (room as unknown as { viewFor: () => unknown }).viewFor = () => ({});
    const saveGame = (g: unknown) => (room as unknown as { saveGame: (g: unknown) => Promise<void> }).saveGame(g);
    const alarm = () => (room as unknown as { alarm: () => Promise<void> }).alarm();

    await saveGame(finishedCharades()); // the state change that ends the game
    expect(s.get("finished")).not.toBe(true);
    expect(s.get("finishPending")).toBe(true);
    expect(alarms[alarms.length - 1]).toBeGreaterThan(Date.now() - 1000); // a retry is scheduled

    await alarm(); // the retry: the write now succeeds
    expect(s.get("finished")).toBe(true);
    expect(s.get("finishPending")).toBeUndefined();
    expect(writes.filter((w) => w.sql.startsWith("INSERT INTO saved_games")).length).toBe(1);
  });
});

describe("OPS-010: a pending history write survives the game being replaced", () => {
  it("the game ends, its write fails, the game is replaced before the retry: the old history is still written once", async () => {
    const store = new Map<string, unknown>([["lobby", lobbyWithOnePlayer()]]);
    const { room, writes, store: s } = makeRoom({ store, failFirstSavedGame: true });
    (room as unknown as { viewFor: () => unknown }).viewFor = () => ({});
    const saveGame = (g: unknown) => (room as unknown as { saveGame: (g: unknown) => Promise<void> }).saveGame(g);

    await saveGame(finishedCharades()); // ends the game; the history write fails and is kept as a plan
    expect(s.get("finishPending")).toBe(true);
    expect(s.get("finishPlan")).toBeDefined();

    await saveGame(null); // the game is replaced before the retry runs
    expect(writes.filter((w) => w.sql.startsWith("INSERT INTO saved_games")).length).toBe(1);
    expect(s.get("finishPending")).toBeUndefined();
    expect(s.get("finishPlan")).toBeUndefined();
  });
});

describe("PERF-015: saving a new game clears the old finished flag only when it is set", () => {
  it("a second game that ends is written too, after the first game's flag is cleared", async () => {
    const store = new Map<string, unknown>([["lobby", lobbyWithOnePlayer()]]);
    const { room, writes, store: s } = makeRoom({ store });
    (room as unknown as { viewFor: () => unknown }).viewFor = () => ({});
    const saveGame = (g: unknown) => (room as unknown as { saveGame: (g: unknown) => Promise<void> }).saveGame(g);
    const inserts = () => writes.filter((w) => w.sql.startsWith("INSERT INTO saved_games")).length;

    await saveGame(finishedCharades());
    expect(inserts()).toBe(1);
    expect(s.get("finished")).toBe(true);

    await saveGame({ id: "charades", state: { done: false, used: [] } }); // a new game starts: the old flag goes
    expect(s.get("finished")).toBeUndefined();

    await saveGame(finishedCharades()); // the new game ends: its history is written, not skipped
    expect(inserts()).toBe(2);
  });
});
