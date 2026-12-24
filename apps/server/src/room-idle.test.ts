// PERF-016: a room nobody uses for 12 hours is wiped by its alarm, even if nobody touches it again.
import { beforeAll, describe, expect, it } from "vitest";
import { ROOM_TTL_MS } from "@pingo/engine";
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
  const alarms: (number | null)[] = [];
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
      setAlarm: async (t: number) => { alarms.push(t); },
      deleteAlarm: async () => { alarms.push(null); },
    },
    waitUntil: () => {}, getWebSockets: () => sockets,
    acceptWebSocket: () => {},
    setWebSocketAutoResponse: () => {},
  };
  const DB = { prepare: () => ({ bind: () => ({ all: async () => ({ results: [] }), first: async () => null, run: async () => ({}) }), all: async () => ({ results: [] }), run: async () => ({}) }), batch: async () => [] };
  const room = new Room(state as never, { DB: DB as never });
  (room as unknown as { roomCode: string }).roomCode = "ABCD";
  return { room, store, sockets, alarms };
}

describe("room idle expiry (PERF-016)", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("a room idle for 12 hours is wiped by its alarm, with no one connected", async () => {
    const { room, store } = makeRoom();
    store.set("lobby", { roomCode: "ABCD", players: [], hostId: null });
    store.set("lastActive", Date.now() - ROOM_TTL_MS - 60_000);
    await room.alarm();
    expect(store.has("lobby")).toBe(false);
    expect(store.has("lastActive")).toBe(false);
  });

  // BIZ-010: an open TV does not keep an idle room alive. The room closes and the TV is told.
  it("an idle room closes even with a TV connected, and the TV is closed", async () => {
    const { room, store, sockets } = makeRoom();
    store.set("lobby", { roomCode: "ABCD", players: [], hostId: null });
    store.set("lastActive", Date.now() - ROOM_TTL_MS - 60_000);
    const tv = new FakeSocket();
    let closed = false;
    tv.close = () => { closed = true; };
    sockets.push(tv);
    await room.alarm();
    expect(store.has("lobby")).toBe(false);
    expect(closed).toBe(true);
  });

  // BIZ-010: a socket that closes after the wipe must not save an empty room back.
  it("a socket that closes after the wipe does not recreate the room", async () => {
    const { room, store, sockets } = makeRoom();
    store.set("lobby", { roomCode: "ABCD", players: [], hostId: null });
    store.set("lastActive", Date.now() - ROOM_TTL_MS - 60_000);
    const tv = new FakeSocket();
    sockets.push(tv);
    await room.alarm();
    await (room as unknown as { webSocketClose: (ws: unknown, code: number) => Promise<void> }).webSocketClose(tv, 1000);
    expect(store.has("lobby")).toBe(false);
  });

  it("an active room's next check is 12 hours after its last activity", async () => {
    const { room, store, alarms } = makeRoom();
    const last = Date.now() - 60_000;
    store.set("lobby", { roomCode: "ABCD", players: [], hostId: null });
    store.set("lastActive", last);
    await room.alarm();
    expect(alarms[alarms.length - 1]).toBe(last + ROOM_TTL_MS);
  });
});
