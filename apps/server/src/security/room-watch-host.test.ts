// Proof draft (SEC-001): a logged-in account that is not in a room can take host powers by sending `watch`.
// Drives the real Room Durable Object class with an in-memory stand-in for the runtime's storage and sockets.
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
      setAlarm: async () => {},
      deleteAlarm: async () => {},
    },
    waitUntil: () => {}, getWebSockets: () => sockets,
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

describe("SEC-001 watch grants host powers", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("control: the creator's TV can end a game (host)", async () => {
    const { room, connect } = makeRoom();
    const tv = connect("owner-user");
    await room.webSocketMessage(tv as never, JSON.stringify({ type: "watch", token: TV_TOKEN, claimHost: true }));
    await room.webSocketMessage(tv as never, JSON.stringify({ type: "endGame" }));
    expect(tv.sent.some((m) => m.type === "error" && m.message === "not_allowed")).toBe(false);
  });

  it("a logged-in account that never joined the room cannot end the host's game", async () => {
    const { room, connect } = makeRoom();
    const tv = connect("owner-user");
    await room.webSocketMessage(tv as never, JSON.stringify({ type: "watch", token: TV_TOKEN, claimHost: true }));
    const attacker = connect("stranger-user"); // signed in, knows the 4-letter code, no seat
    await room.webSocketMessage(attacker as never, JSON.stringify({ type: "watch", token: ATTACKER_TOKEN }));
    await room.webSocketMessage(attacker as never, JSON.stringify({ type: "endGame" }));
    // Expected: refused with not_allowed. Actual (per code trace): the watch socket is marked screen:true and passes isHost.
    expect(attacker.sent.some((m) => m.type === "error" && m.message === "not_allowed")).toBe(true);
  });
  it("SEC-001b: a watcher can claim a seated host's account id and kick a player as that host", async () => {
    const OWNER = "44444444-4444-4444-8444-444444444444";
    const VICTIM = "55555555-5555-4555-8555-555555555555";
    const { room, connect } = makeRoom();
    const tv = connect(OWNER);
    await room.webSocketMessage(tv as never, JSON.stringify({ type: "join", name: "Host" }));
    const victim = connect(VICTIM);
    await room.webSocketMessage(victim as never, JSON.stringify({ type: "join", name: "Vic" }));
    // Lobby broadcasts already tell every socket the other players' ids (playerId = account id).
    const attacker = connect("stranger-user");
    await room.webSocketMessage(attacker as never, JSON.stringify({ type: "watch", token: OWNER }));
    await room.webSocketMessage(attacker as never, JSON.stringify({ type: "host", command: "kick", playerId: VICTIM }));
    // Expected: not_allowed. Actual (per code trace): the watcher acts as OWNER and the victim is removed.
    expect(victim.sent.some((m) => m.type === "kicked")).toBe(false);
  });
});
