// Proof (SEC-012 in security.json): a logged-in stranger who learns a seated player's
// account id (shown in every lobby broadcast) can send watch(token=victim) then join(token=victim).
// The watch clears the server-verified userId from the socket attachment, so join falls back to the
// client-supplied token and the stranger's socket takes the victim's seat: it then receives the victim's
// private playerView (secret role) and can act as the victim.
import { beforeAll, describe, expect, it } from "vitest";
import { Room } from "../room";

class FakeSocket {
  readyState = 1;
  attachment: unknown = null;
  sent: Record<string, unknown>[] = [];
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
  const room = new Room(state as never, { DB: { prepare: () => ({ bind: () => ({ all: async () => ({ results: [] }), first: async () => null, run: async () => ({}) }), all: async () => ({ results: [] }) }), batch: async () => [] } as never });
  (room as unknown as { roomCode: string }).roomCode = "ABCD";
  const connect = (userId: string | null) => {
    const ws = new FakeSocket();
    ws.serializeAttachment({ playerId: null, userId });
    sockets.push(ws);
    return ws;
  };
  return { room, connect };
}

const send = (room: Room, ws: FakeSocket, msg: object) => room.webSocketMessage(ws as never, JSON.stringify(msg));
const ids = ["aaaaaaa1-1111-4111-8111-111111111111", "aaaaaaa2-2222-4222-8222-222222222222", "aaaaaaa3-3333-4333-8333-333333333333",
  "aaaaaaa4-4444-4444-8444-444444444444", "aaaaaaa5-5555-4555-8555-555555555555"];
const TV = "bbbbbbb1-1111-4111-8111-111111111111";
const STRANGER = "ccccccc1-1111-4111-8111-111111111111";

describe("seat takeover via watch then join (hidden role leak)", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("control: the seated victim receives their own secret role in their view", async () => {
    const { room, connect } = makeRoom();
    const tv = connect("owner-user");
    await send(room, tv, { type: "watch", token: TV, claimHost: true });
    const players = ids.map((id) => ({ id, ws: connect(id) }));
    for (const p of players) await send(room, p.ws, { type: "join", name: `P${ids.indexOf(p.id)}` });
    await send(room, tv, { type: "start", game: "secretHitler", config: {} });
    const victimSocket = players[1].ws;
    const last = [...victimSocket.sent].reverse().find((m) => m.type === "game") as { view: { me?: { role?: string } } } | undefined;
    expect(last?.view?.me?.role).toBeTruthy();
  });

  it("a stranger cannot take a seated player's seat and read their role", async () => {
    const { room, connect } = makeRoom();
    const tv = connect("owner-user");
    await send(room, tv, { type: "watch", token: TV, claimHost: true });
    const players = ids.map((id) => ({ id, ws: connect(id) }));
    for (const p of players) await send(room, p.ws, { type: "join", name: `P${ids.indexOf(p.id)}` });
    await send(room, tv, { type: "start", game: "secretHitler", config: {} });
    const victim = ids[1];
    const stranger = connect(STRANGER);
    await send(room, stranger, { type: "watch", token: victim });
    await send(room, stranger, { type: "join", name: "Xyz", token: victim });
    const hellos = stranger.sent.filter((m) => m.type === "hello") as { playerId?: string; rejoined?: boolean }[];
    const hello = hellos[hellos.length - 1];
    const leaked = stranger.sent.some((m) => m.type === "game" && (m as { view: { me?: { id?: string; role?: string } } }).view?.me?.id === victim);
    // Expected: the stranger is not given the victim's seat and never receives the victim's view.
    expect(hello?.playerId === victim && hello?.rejoined === true).toBe(false);
    expect(leaked).toBe(false);
  });

  it("a guest (no session) cannot join with a logged-in player's seat id as its token", async () => {
    const { room, connect } = makeRoom();
    const tv = connect("owner-user");
    await send(room, tv, { type: "watch", token: TV, claimHost: true });
    const players = ids.map((id) => ({ id, ws: connect(id) }));
    for (const p of players) await send(room, p.ws, { type: "join", name: `P${ids.indexOf(p.id)}` });
    await send(room, tv, { type: "start", game: "secretHitler", config: {} });
    // The seat id is visible to every socket in the lobby broadcast, so a guest can learn it.
    const seatOfVictim = (players[1].ws.sent.find((m) => m.type === "hello") as { playerId: string }).playerId;
    const guest = connect(null);
    await send(room, guest, { type: "join", name: "Guest", token: seatOfVictim });
    const leaked = guest.sent.some((m) => m.type === "game" && (m as { view: { me?: { role?: string } } }).view?.me?.role);
    const tookSeat = guest.sent.some((m) => m.type === "hello" && (m as { playerId?: string }).playerId === seatOfVictim);
    expect(tookSeat).toBe(false);
    expect(leaked).toBe(false);
  });
});
