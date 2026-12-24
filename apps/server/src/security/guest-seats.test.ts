// SEC-012: a guest's seat is kept by a secret the server issues. The seat id is public (lobby broadcasts); the secret
// is sent once, to the device that joined, and only its hash is stored. Another guest cannot take the seat by its id.
import { beforeAll, describe, expect, it } from "vitest";
import { Room } from "../room";

class FakeSocket {
  readyState = 1;
  attachment: unknown = null;
  sent: Record<string, unknown>[] = [];
  serializeAttachment(a: unknown) { this.attachment = a; }
  deserializeAttachment() { return this.attachment; }
  close() {}
  send(s: string) { this.sent.push(JSON.parse(s)); }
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
  const room = new Room(state as never, { DB: { prepare: () => ({ bind: () => ({ all: async () => ({ results: [] }), first: async () => null, run: async () => ({}) }), all: async () => ({ results: [] }) }), batch: async () => [] } as never });
  (room as unknown as { roomCode: string }).roomCode = "ABCD";
  const connect = (userId: string | null) => {
    const ws = new FakeSocket();
    ws.serializeAttachment({ playerId: null, userId });
    sockets.push(ws);
    return ws;
  };
  return { room, connect, sockets };
}

const send = (room: Room, ws: FakeSocket, msg: object) => room.webSocketMessage(ws as never, JSON.stringify(msg));
const hello = (ws: FakeSocket) => [...ws.sent].reverse().find((m) => m.type === "hello") as { playerId: string; resumeToken?: string; rejoined: boolean } | undefined;

describe("guest seats (SEC-012)", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("a guest join is answered with a resume secret that the lobby never shows", async () => {
    const { room, connect, sockets } = makeRoom();
    const a = connect(null);
    await send(room, a, { type: "join", name: "Ann" });
    const h = hello(a)!;
    expect(h.resumeToken).toBeTruthy();
    const b = connect(null);
    await send(room, b, { type: "join", name: "Bob" });
    // Ann gets the secret in her own hello only; no other message carries it, and no other socket sees it.
    expect(JSON.stringify(a.sent.filter((m) => m.type !== "hello"))).not.toContain(h.resumeToken!);
    for (const s of sockets.filter((x) => x !== a)) expect(JSON.stringify(s.sent)).not.toContain(h.resumeToken!);
    expect(JSON.stringify(sockets.map((s) => s.sent))).toContain(h.playerId); // the seat id is public
  });

  it("another guest cannot take the seat with its public id", async () => {
    const { room, connect } = makeRoom();
    const a = connect(null);
    await send(room, a, { type: "join", name: "Ann" });
    const seatA = hello(a)!.playerId;
    const b = connect(null);
    await send(room, b, { type: "join", name: "Mallory", token: seatA });
    expect(hello(b)?.playerId).not.toBe(seatA);
  });

  it("the guest keeps its seat with its resume secret", async () => {
    const { room, connect } = makeRoom();
    const a = connect(null);
    await send(room, a, { type: "join", name: "Ann" });
    const h = hello(a)!;
    const again = connect(null);
    await send(room, again, { type: "join", name: "Ann", token: h.resumeToken });
    expect(hello(again)?.playerId).toBe(h.playerId);
    expect(hello(again)?.rejoined).toBe(true);
  });
});
