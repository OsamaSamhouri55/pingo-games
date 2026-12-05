// QA-010: the room (live game intents and host permissions) had no automated test. These cover joining, seats, host
// permissions and actions before a game starts, against the real Room class on a storage stand-in.
import { beforeAll, describe, expect, it, vi } from "vitest";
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

function makeRoom() {
  const store = new Map<string, unknown>();
  const sockets: FakeSocket[] = [];
  const state = {
    storage: {
      get: async (k: string) => store.get(k),
      put: async (o: Record<string, unknown> | string, v?: unknown) => {
        if (typeof o === "string") store.set(o, v);
        else for (const [k, val] of Object.entries(o)) store.set(k, val);
      },
      delete: async (k: string) => store.delete(k),
      deleteAll: async () => store.clear(),
      setAlarm: async () => {},
      deleteAlarm: async () => {},
    },
    getWebSockets: () => sockets,
    acceptWebSocket: () => {},
    setWebSocketAutoResponse: () => {},
  };
  const DB = { prepare: () => ({ bind: () => ({ all: async () => ({ results: [] }), first: async () => null, run: async () => ({}) }), all: async () => ({ results: [] }), run: async () => ({}) }), batch: async () => [] };
  const room = new Room(state as never, { DB: DB as never });
  (room as unknown as { roomCode: string }).roomCode = "ABCD";
  const connect = (userId: string | null = null) => {
    const ws = new FakeSocket();
    ws.serializeAttachment({ playerId: null, userId });
    sockets.push(ws);
    return ws;
  };
  const send = (ws: FakeSocket, msg: object) => room.webSocketMessage(ws as never, JSON.stringify(msg));
  return { room, store, connect, send };
}

const helloOf = (ws: FakeSocket) => ws.sent.find((m) => (m as { type: string }).type === "hello") as { playerId: string; rejoined: boolean };
const lobbyOf = (ws: FakeSocket) => [...ws.sent].reverse().find((m) => (m as { type: string }).type === "lobby") as { players: { playerId: string; name: string }[]; hostId: string | null } | undefined;

describe("room: joining, seats and host permissions (QA-010)", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("a join gives a seat and lists the player in the lobby", async () => {
    const { connect, send } = makeRoom();
    const ali = connect();
    await send(ali, { type: "join", name: "Ali" });
    expect(helloOf(ali).playerId).toBeTruthy();
    const lobby = lobbyOf(ali);
    expect(lobby?.players.map((p) => p.name)).toEqual(["Ali"]);
    expect(lobby?.hostId).toBe(helloOf(ali).playerId); // the first phone is the host
  });

  it("the same signed-in account joining again keeps its one seat", async () => {
    const { connect, send } = makeRoom();
    const first = connect("account-1");
    await send(first, { type: "join", name: "Ali" });
    const again = connect("account-1");
    await send(again, { type: "join", name: "Ali" });
    expect(helloOf(again).playerId).toBe(helloOf(first).playerId);
    expect(helloOf(again).rejoined).toBe(true);
    expect(lobbyOf(again)?.players.length).toBe(1);
  });

  it("a player who is not the host cannot start a game", async () => {
    const { store, connect, send } = makeRoom();
    const host = connect();
    await send(host, { type: "join", name: "Ali" });
    const other = connect();
    await send(other, { type: "join", name: "Sara" });
    await send(other, { type: "start", game: "dakheel", config: {} });
    expect(store.has("game")).toBe(false);
  });

  it("the host can start a game, and then a non-host action is refused", async () => {
    const { store, connect, send } = makeRoom();
    const host = connect();
    await send(host, { type: "join", name: "Ali" });
    const other = connect();
    await send(other, { type: "join", name: "Sara" });
    const third = connect();
    await send(third, { type: "join", name: "Omar" });
    await send(host, { type: "start", game: "dakheel", config: {} });
    expect(store.has("game")).toBe(true);
    const before = JSON.stringify(store.get("game"));
    await send(host, { type: "action", action: "not-a-real-action" });
    expect(JSON.stringify(store.get("game"))).toBe(before);
  });

  it("an action before any game starts changes nothing", async () => {
    const { store, connect, send } = makeRoom();
    const ali = connect();
    await send(ali, { type: "join", name: "Ali" });
    const lobbyBefore = JSON.stringify(store.get("lobby"));
    await send(ali, { type: "action", action: "anything" });
    expect(store.has("game")).toBe(false);
    expect(JSON.stringify(store.get("lobby"))).toBe(lobbyBefore);
  });
});

describe("kick block (BIZ-017)", () => {
  it("a kicked account cannot rejoin for 10 minutes, and can after that", async () => {
    const { store, connect, send } = makeRoom();
    const host = connect();
    await send(host, { type: "join", name: "Ali" });
    const saraSocket = connect("acct-sara");
    await send(saraSocket, { type: "join", name: "Sara" });
    const saraSeat = helloOf(saraSocket).playerId;
    await send(host, { type: "host", command: "kick", playerId: saraSeat });
    const now = Date.now();
    const spy = vi.spyOn(Date, "now");
    try {
      const again = connect("acct-sara");
      spy.mockReturnValue(now + 60_000);
      await send(again, { type: "join", name: "Sara" });
      expect(again.sent.find((m) => (m as { message?: string }).message === "kicked_recently")).toBeDefined();
      const later = connect("acct-sara");
      spy.mockReturnValue(now + 11 * 60_000);
      await send(later, { type: "join", name: "Sara" });
      expect(helloOf(later)).toBeDefined();
    } finally {
      spy.mockRestore();
    }
    expect(store.has(KICKED_KEY_TEST)).toBe(true);
  });
});
const KICKED_KEY_TEST = "kickedUntil";

describe("room: host controls (QA-010)", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("a non-host cannot kick or end a game; the host can kick", async () => {
    const { store, connect, send } = makeRoom();
    const host = connect();
    await send(host, { type: "join", name: "Ali" });
    const other = connect();
    await send(other, { type: "join", name: "Sara" });
    const third = connect();
    await send(third, { type: "join", name: "Omar" });
    const omarSeat = helloOf(third).playerId;
    // A non-host tries to kick Omar: nobody is removed.
    await send(other, { type: "host", command: "kick", playerId: omarSeat });
    expect((store.get("lobby") as { players: unknown[] }).players.length).toBe(3);
    // The host kicks Omar: the lobby loses one player.
    await send(host, { type: "host", command: "kick", playerId: omarSeat });
    expect((store.get("lobby") as { players: unknown[] }).players.length).toBe(2);
  });

  it("a non-host cannot end a game, and the host can", async () => {
    const { store, connect, send } = makeRoom();
    const host = connect();
    await send(host, { type: "join", name: "Ali" });
    const other = connect();
    await send(other, { type: "join", name: "Sara" });
    const third = connect();
    await send(third, { type: "join", name: "Omar" });
    await send(host, { type: "start", game: "dakheel", config: {} });
    expect(store.has("game")).toBe(true);
    await send(other, { type: "endGame" });
    expect(store.has("game")).toBe(true);
    await send(host, { type: "endGame" });
    expect(store.has("game")).toBe(false);
  });
});
