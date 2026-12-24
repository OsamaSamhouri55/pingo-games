// LEAD-001 (run 20261208-2338): the host view and the host role must go only to the screen that holds the host token.
// Covers ARCH-004 (any screen got the host view), SEC-018 (a phone or stranger takes an empty or dropped host seat).
import { beforeAll, describe, expect, it } from "vitest";
import { Room } from "../room";

class FakeSocket {
  readyState = 1;
  attachment: unknown = null;
  sent: Record<string, unknown>[] = [];
  serializeAttachment(a: unknown) { this.attachment = a; }
  deserializeAttachment() { return this.attachment; }
  send(s: string) { this.sent.push(JSON.parse(s)); }
  close() { this.readyState = 3; }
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
    waitUntil: () => {}, getWebSockets: () => sockets.filter((s) => s.readyState === 1),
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

const TV = "11111111-1111-4111-8111-111111111111";
const OTHER_SCREEN = "44444444-4444-4444-8444-444444444444";
const ATTACKER_SCREEN = "22222222-2222-4222-8222-222222222222";
const helloOf = (ws: FakeSocket) => ws.sent.find((m) => m.type === "hello") as { playerId: string };
const lastGame = (ws: FakeSocket) => [...ws.sent].reverse().find((m) => m.type === "game") as { view: unknown } | undefined;

describe("LEAD-001: only the host screen sees the host view (ARCH-004)", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("control: the screen holding the host token gets the host view while a game runs", async () => {
    const { connect, send } = makeRoom();
    const tv = connect();
    await send(tv, { type: "watch", token: TV, claimHost: true });
    for (const name of ["Ali", "Sara", "Omar", "Dina"]) { const p = connect(); await send(p, { type: "join", name }); }
    await send(tv, { type: "start", game: "dakheel", config: {} });
    expect(tv.sent.some((m) => m.type === "error")).toBe(false);
    expect(lastGame(tv)?.view).not.toBeNull();
  });

  it("ARCH-004: a screen with another token gets no host view while a game runs", async () => {
    const { connect, send } = makeRoom();
    const tv = connect();
    await send(tv, { type: "watch", token: TV, claimHost: true });
    for (const name of ["Ali", "Sara", "Omar", "Dina"]) { const p = connect(); await send(p, { type: "join", name }); }
    await send(tv, { type: "start", game: "dakheel", config: {} });
    const stranger = connect();
    await send(stranger, { type: "watch", token: OTHER_SCREEN });
    expect(lastGame(stranger)?.view ?? null).toBeNull();
  });
});

describe("LEAD-001: the host role cannot be taken by a stranger (SEC-018)", () => {
  it("a phone cannot take host from a guest TV that dropped, and cannot kick", async () => {
    const { connect, send } = makeRoom();
    const tv = connect();
    await send(tv, { type: "watch", token: TV, claimHost: true });
    const victim = connect();
    await send(victim, { type: "join", name: "Sara" });
    const attacker = connect();
    await send(attacker, { type: "join", name: "Omar" });
    tv.readyState = 3; // the TV drops
    await send(attacker, { type: "watch", token: ATTACKER_SCREEN, claimHost: true });
    await send(attacker, { type: "host", command: "kick", playerId: helloOf(victim).playerId });
    expect(attacker.sent.some((m) => m.type === "error" && m.message === "not_allowed")).toBe(true);
  });

  it("the TV that opened the room can reclaim host with its own token", async () => {
    const { connect, send } = makeRoom();
    const tv = connect();
    await send(tv, { type: "watch", token: TV, claimHost: true });
    const phone = connect();
    await send(phone, { type: "join", name: "Ali" });
    tv.readyState = 3;
    const tv2 = connect();
    await send(tv2, { type: "watch", token: TV, claimHost: true });
    expect(tv2.sent.some((m) => m.type === "error")).toBe(false);
  });

  it("after the host account is deleted, the next stranger who joins does not become host", async () => {
    const { room, connect, send } = makeRoom();
    const host = connect("host-account");
    await send(host, { type: "join", name: "Ali" });
    const hostId = helloOf(host).playerId;
    await room.fetch(new Request("https://room/forget", { method: "POST", body: JSON.stringify({ userId: "host-account" }) }));
    const stranger = connect();
    await send(stranger, { type: "join", name: "Omar" });
    const strangerId = helloOf(stranger).playerId;
    const lobby = [...stranger.sent].reverse().find((m) => m.type === "lobby") as { hostId: string | null } | undefined;
    expect(hostId).not.toBe(strangerId);
    expect(lobby?.hostId).not.toBe(strangerId);
  });
});
