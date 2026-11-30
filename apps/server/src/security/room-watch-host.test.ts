// SEC-001: only the room owner's screen has host powers. A watch message from any other account, or one that names
// a seated player's id, gets no host rights. Drives the real Room Durable Object with an in-memory storage and sockets.
import { beforeAll, describe, expect, it } from "vitest";
import { Room } from "../room";

class FakeSocket {
  readyState = 1;
  attachment: unknown = null;
  sent: { type: string; message?: string }[] = [];
  serializeAttachment(a: unknown) { this.attachment = a; }
  deserializeAttachment() { return this.attachment; }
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
    },
    getWebSockets: () => sockets,
    acceptWebSocket: () => {},
    setWebSocketAutoResponse: () => {},
  };
  const room = new Room(state as never, { DB: {} as never });
  (room as unknown as { roomCode: string }).roomCode = "ABCD";
  // The Worker sets x-user-id from the signed-in session; the room trusts that header only.
  const connect = (userId: string | null) => {
    const ws = new FakeSocket();
    ws.serializeAttachment({ playerId: null, userId });
    sockets.push(ws);
    return ws;
  };
  return { room, connect };
}

const TV_TOKEN = "11111111-1111-4111-8111-111111111111";
const ATTACKER_TOKEN = "22222222-2222-4222-8222-222222222222";
const notAllowed = (ws: FakeSocket) => ws.sent.some((m) => m.type === "error" && m.message === "not_allowed");
// A refused socket gets an error: not_joined (no seat, no host) or not_allowed (a seat without host rights).
const refused = (ws: FakeSocket) => ws.sent.some((m) => m.type === "error");

describe("SEC-001 watch grants host powers", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("control: the owner's TV can end a game (host)", async () => {
    const { room, connect } = makeRoom();
    const tv = connect("owner-user");
    await room.webSocketMessage(tv as never, JSON.stringify({ type: "watch", token: TV_TOKEN, claimHost: true }));
    await room.webSocketMessage(tv as never, JSON.stringify({ type: "endGame" }));
    expect(notAllowed(tv)).toBe(false);
  });

  it("a signed-in account that never joined cannot end the host's game", async () => {
    const { room, connect } = makeRoom();
    const tv = connect("owner-user");
    await room.webSocketMessage(tv as never, JSON.stringify({ type: "watch", token: TV_TOKEN, claimHost: true }));
    const attacker = connect("stranger-user");
    await room.webSocketMessage(attacker as never, JSON.stringify({ type: "watch", token: ATTACKER_TOKEN }));
    await room.webSocketMessage(attacker as never, JSON.stringify({ type: "endGame" }));
    expect(refused(attacker)).toBe(true);
  });

  it("SEC-001b: a watcher who names a seated host's account id cannot kick a player", async () => {
    const OWNER = "44444444-4444-4444-8444-444444444444";
    const VICTIM = "55555555-5555-4555-8555-555555555555";
    const { room, connect } = makeRoom();
    const tv = connect(OWNER);
    await room.webSocketMessage(tv as never, JSON.stringify({ type: "join", name: "Host" }));
    const victim = connect(VICTIM);
    await room.webSocketMessage(victim as never, JSON.stringify({ type: "join", name: "Vic" }));
    const attacker = connect("stranger-user");
    await room.webSocketMessage(attacker as never, JSON.stringify({ type: "watch", token: OWNER }));
    await room.webSocketMessage(attacker as never, JSON.stringify({ type: "host", command: "kick", playerId: VICTIM }));
    expect(victim.sent.some((m) => m.type === "kicked")).toBe(false);
  });

  it("a stranger cannot claim host while the owner's screen is offline", async () => {
    const { room, connect } = makeRoom();
    const tv = connect("owner-user");
    await room.webSocketMessage(tv as never, JSON.stringify({ type: "watch", token: TV_TOKEN, claimHost: true }));
    tv.readyState = 3; // the owner's TV drops
    const attacker = connect("stranger-user");
    await room.webSocketMessage(attacker as never, JSON.stringify({ type: "watch", token: ATTACKER_TOKEN, claimHost: true }));
    await room.webSocketMessage(attacker as never, JSON.stringify({ type: "endGame" }));
    expect(refused(attacker)).toBe(true);
  });

  it("the owner's screen can come back and host after dropping", async () => {
    const { room, connect } = makeRoom();
    const tv = connect("owner-user");
    await room.webSocketMessage(tv as never, JSON.stringify({ type: "watch", token: TV_TOKEN, claimHost: true }));
    tv.readyState = 3;
    const tv2 = connect("owner-user");
    await room.webSocketMessage(tv2 as never, JSON.stringify({ type: "watch", token: TV_TOKEN, claimHost: true }));
    await room.webSocketMessage(tv2 as never, JSON.stringify({ type: "endGame" }));
    expect(notAllowed(tv2)).toBe(false);
  });
});
