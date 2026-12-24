// SEC-006: signing out closes that account's open room sockets; other players' sockets stay open. The seat is kept.
import { beforeAll, describe, expect, it } from "vitest";
import { Room } from "../room";

class FakeSocket {
  readyState = 1;
  attachment: unknown = null;
  closed = false;
  serializeAttachment(a: unknown) { this.attachment = a; }
  deserializeAttachment() { return this.attachment; }
  send() {}
  close() { this.closed = true; }
}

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
      deleteAll: async () => store.clear(),
      setAlarm: async () => {},
      deleteAlarm: async () => {},
    },
    waitUntil: () => {}, getWebSockets: () => sockets,
    acceptWebSocket: () => {},
    setWebSocketAutoResponse: () => {},
  };
  const DB = { prepare: () => ({ bind: () => ({ all: async () => ({ results: [] }), first: async () => null, run: async () => ({}) }), all: async () => ({ results: [] }), run: async () => ({}) }), batch: async () => [] };
  const room = new Room(state as never, { DB: DB as never });
  (room as unknown as { roomCode: string }).roomCode = "ABCD";
  const connect = (userId: string) => { const ws = new FakeSocket(); ws.serializeAttachment({ playerId: "seat-" + userId, userId }); sockets.push(ws); return ws; };
  return { room, connect };
}

describe("signing out closes the account's room sockets (SEC-006)", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });
  it("closes only the signed-out account's sockets", async () => {
    const { room, connect } = makeRoom();
    const ali = connect("u1");
    const sara = connect("u2");
    const res = await room.fetch(new Request("https://room/signout", { method: "POST", body: JSON.stringify({ userId: "u1" }) }));
    expect(res.status).toBe(200);
    expect(ali.closed).toBe(true);
    expect(sara.closed).toBe(false);
    expect((ali.attachment as { userId: string | null }).userId).toBeNull();
    expect((ali.attachment as { playerId: string }).playerId).toBe("seat-u1"); // the seat is kept
  });
});
