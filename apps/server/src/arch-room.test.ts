// ARCH-003: a game id with no view must fail closed (no view), not get another game's view.
// ARCH-005: a finished game is written once, even when a write fails and is retried.
import { beforeAll, describe, expect, it } from "vitest";
import { Room } from "./room";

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
    },
    getWebSockets: () => sockets,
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
  return { room, store, sockets, writes };
}

const finishedCharades = () => ({
  id: "charades", state: { done: true, used: [] },
});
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

describe("ARCH-005: a finished game is written once, even after a failed write", () => {
  it("retries after a failed write and writes the history row exactly once", async () => {
    const store = new Map<string, unknown>([["lobby", lobbyWithOnePlayer()], ["game", finishedCharades()]]);
    const { room, writes, store: s } = makeRoom({ store, failFirstSavedGame: true });
    // The view is not under test here; the history write is.
    (room as unknown as { viewFor: () => unknown }).viewFor = () => ({});
    const broadcast = () => (room as unknown as { broadcast: () => Promise<void> }).broadcast();

    await broadcast().catch(() => {});
    expect(s.get("finished")).not.toBe(true);

    await broadcast();
    expect(s.get("finished")).toBe(true);
    const saved = writes.filter((w) => w.sql.startsWith("INSERT INTO saved_games"));
    expect(saved.length).toBe(1); // exactly one history row
  });
});
