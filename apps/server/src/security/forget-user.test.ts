import { beforeAll, describe, expect, it } from "vitest";
import { Room } from "../room";

// OPS-008: deleting an account removes the player from every room they joined and closes their sockets.
class FakeSocket {
  readyState = 1;
  attachment: unknown = null;
  sent: Record<string, unknown>[] = [];
  serializeAttachment(a: unknown) { this.attachment = a; }
  deserializeAttachment() { return this.attachment; }
  closed = false;
  close() { this.closed = true; }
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
  return { room, connect, store };
}


const send = (room: Room, ws: FakeSocket, msg: object) => room.webSocketMessage(ws as never, JSON.stringify(msg));
const TV = "bbbbbbb1-1111-4111-8111-111111111111";
const forget = (room: Room, userId: string) =>
  room.fetch(new Request("https://room/forget", { method: "POST", body: JSON.stringify({ userId }) }));
const lastLobby = (ws: FakeSocket) => [...ws.sent].reverse().find((m) => m.type === "lobby") as { players: { playerId: string; name: string }[]; hostId: string | null } | undefined;

describe("account deletion reaches the room (OPS-008)", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("removes the player from the lobby and closes their socket", async () => {
    const { room, connect } = makeRoom();
    const tv = connect("owner-user");
    await send(room, tv, { type: "watch", token: TV, claimHost: true });
    const gone = connect("gone-user");
    await send(room, gone, { type: "join", name: "Gone" });
    const stays = connect("stay-user");
    await send(room, stays, { type: "join", name: "Stays" });

    await forget(room, "gone-user");

    // Seats are random per room (ARCH-017), so check by name.
    const names = (lobby: { players: { name: string }[] }) => lobby.players.map((p) => p.name);
    expect(names(lastLobby(stays)!)).not.toContain("Gone");
    expect(names(lastLobby(stays)!)).toContain("Stays");
    expect(gone.closed).toBe(true);
    expect(stays.closed).toBe(false);
  });

  it("clears the host role when the host deleted their account", async () => {
    const { room, connect } = makeRoom();
    const host = connect("host-user");
    await send(room, host, { type: "join", name: "Host" });
    const other = connect("other-user");
    await send(room, other, { type: "join", name: "Other" });

    await forget(room, "host-user");

    expect(lastLobby(other)!.hostId).toBeNull();
    expect(host.closed).toBe(true);
  });

  it("does nothing for a user who is not in the room", async () => {
    const { room, connect } = makeRoom();
    const p = connect("p-user");
    await send(room, p, { type: "join", name: "P" });
    const before = p.sent.length;
    await forget(room, "nobody-user");
    expect(p.sent.length).toBe(before);
    expect(p.closed).toBe(false);
  });

  // A game in progress keeps no part of a deleted player: it ends (OPS-008, option chosen 3 Dec).
  it("ends a game in progress when a seated player deletes their account", async () => {
    const { room, connect, store } = makeRoom();
    const tv = connect("owner-user");
    await send(room, tv, { type: "watch", token: TV, claimHost: true });
    for (let i = 1; i <= 5; i++) {
      const ws = connect(`p${i}-user`);
      await send(room, ws, { type: "join", name: `P${i}` });
    }
    await send(room, tv, { type: "start", game: "secretHitler", config: {} });
    expect(store.has("game")).toBe(true);

    await forget(room, "p3-user");

    expect(store.has("game")).toBe(false);
  });
});
