// ARCH-017: a logged-in player's seat id is random per room. The account id never appears in anything a room sends.
import { beforeAll, describe, expect, it } from "vitest";
import { Room } from "../room";

class FakeSocket {
  readyState = 1;
  attachment: unknown = null;
  sent: unknown[] = [];
  serializeAttachment(a: unknown) { this.attachment = a; }
  deserializeAttachment() { return this.attachment; }
  send(s: string) { this.sent.push(JSON.parse(s)); }
  close() {}
}

const ACCOUNT = "9f1c2e3d-1111-4222-8333-444455556666";

function makeRoom() {
  const sockets: FakeSocket[] = [];
  const store = new Map<string, unknown>();
  const state = {
    storage: {
      get: async (k: string) => store.get(k),
      put: async (o: Record<string, unknown> | string, v?: unknown) => {
        if (typeof o === "string") store.set(o, v);
        else for (const [k, val] of Object.entries(o)) store.set(k, val);
      },
      delete: async (k: string) => store.delete(k),
      setAlarm: async () => {},
      deleteAlarm: async () => {},
      deleteAll: async () => store.clear(),
    },
    waitUntil: () => {}, getWebSockets: () => sockets,
    acceptWebSocket: () => {},
    setWebSocketAutoResponse: () => {},
  };
  const DB = { prepare: () => ({ bind: () => ({ all: async () => ({ results: [] }), first: async () => null, run: async () => ({}) }), all: async () => ({ results: [] }), run: async () => ({}) }), batch: async () => [] };
  const room = new Room(state as never, { DB: DB as never });
  (room as unknown as { roomCode: string }).roomCode = "ABCD";
  const connect = (userId: string | null) => {
    const ws = new FakeSocket();
    ws.serializeAttachment({ playerId: null, userId });
    sockets.push(ws);
    return ws;
  };
  return { room, connect };
}

describe("seat ids are not account ids (ARCH-017)", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("a signed-in player's seat is not their account id, and no message carries it", async () => {
    const { room, connect } = makeRoom();
    const me = connect(ACCOUNT);
    const other = connect("guest-user");
    await room.webSocketMessage(me as never, JSON.stringify({ type: "join", name: "Ali" }));
    await room.webSocketMessage(other as never, JSON.stringify({ type: "join", name: "Bo", token: "22222222-2222-4222-8222-222222222222" }));
    const hello = me.sent.find((m) => (m as { type: string }).type === "hello") as { playerId: string };
    expect(hello.playerId).not.toBe(ACCOUNT);
    for (const ws of [me, other]) expect(JSON.stringify(ws.sent)).not.toContain(ACCOUNT);
  });

  it("the same account gets the same seat again after reconnecting", async () => {
    const { room, connect } = makeRoom();
    const first = connect(ACCOUNT);
    await room.webSocketMessage(first as never, JSON.stringify({ type: "join", name: "Ali" }));
    const seat1 = (first.sent.find((m) => (m as { type: string }).type === "hello") as { playerId: string }).playerId;
    const again = connect(ACCOUNT);
    await room.webSocketMessage(again as never, JSON.stringify({ type: "join", name: "Ali" }));
    const seat2 = (again.sent.find((m) => (m as { type: string }).type === "hello") as { playerId: string }).playerId;
    expect(seat2).toBe(seat1);
  });
});
