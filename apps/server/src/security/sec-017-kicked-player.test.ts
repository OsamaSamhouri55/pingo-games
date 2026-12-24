// SEC-017 (run 20261208-2338): a player the host removed mid-game must not keep playing the running game.
// The kick takes the seat out of the lobby, but the running game still holds the id. Neither the removed player's own
// socket nor a `watch` socket that reuses the id may act. Uses the real Room class on a storage stand-in.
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
  const connect = () => { const ws = new FakeSocket(); ws.serializeAttachment({ playerId: null, userId: null }); sockets.push(ws); return ws; };
  const send = (ws: FakeSocket, msg: object) => room.webSocketMessage(ws as never, JSON.stringify(msg));
  return { store, connect, send };
}

const helloOf = (ws: FakeSocket) => ws.sent.find((m) => m.type === "hello") as { playerId: string };
const scoresOf = (store: Map<string, unknown>) => (store.get("game") as { state: { scores: Record<string, number> } }).state.scores;

describe("SEC-017: a player removed mid-game cannot keep playing the running game", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });

  // The drawer is random (the first of a shuffled order), so each test picks a seated player who is not drawing.
  const startDrawing = async (store: Map<string, unknown>, host: FakeSocket, send: (ws: FakeSocket, m: object) => Promise<void>) => {
    await send(host, { type: "start", game: "drawing", config: { rounds: 1, seconds: 60 } });
    const game = store.get("game") as { state: { word: { en: string }; order: string[]; turnIndex: number } };
    return { word: game.state.word.en, drawerId: game.state.order[game.state.turnIndex] };
  };

  async function setUp() {
    const room = makeRoom();
    const host = room.connect(); await room.send(host, { type: "join", name: "Ali" });
    const sara = room.connect(); await room.send(sara, { type: "join", name: "Sara" });
    const omar = room.connect(); await room.send(omar, { type: "join", name: "Omar" });
    const { word, drawerId } = await startDrawing(room.store, host, room.send);
    const kicked = [sara, omar].find((w) => helloOf(w).playerId !== drawerId)!;
    const kickedId = helloOf(kicked).playerId;
    await room.send(host, { type: "host", command: "kick", playerId: kickedId });
    return { ...room, host, kicked, kickedId, word };
  }

  it("control: before the kick, a seated player's correct guess is accepted", async () => {
    const room = makeRoom();
    const host = room.connect(); await room.send(host, { type: "join", name: "Ali" });
    const sara = room.connect(); await room.send(sara, { type: "join", name: "Sara" });
    const omar = room.connect(); await room.send(omar, { type: "join", name: "Omar" });
    const { word, drawerId } = await startDrawing(room.store, host, room.send);
    const guesser = [sara, omar].find((w) => helloOf(w).playerId !== drawerId)!;
    await room.send(guesser, { type: "action", action: "guess", payload: { text: word } });
    expect(scoresOf(room.store)[helloOf(guesser).playerId]).toBe(1);
  });

  it("a player kicked mid-game cannot watch with their old id and guess correctly", async () => {
    const { store, connect, send, kickedId, word } = await setUp();
    const watcher = connect();
    await send(watcher, { type: "watch", token: kickedId });
    await send(watcher, { type: "action", action: "guess", payload: { text: word } });
    expect(watcher.sent.some((m) => m.type === "error" && m.message === "not_allowed")).toBe(true);
    expect(scoresOf(store)[kickedId] ?? 0).toBe(0);
  });

  it("a kicked player who joins again can play the running game again (owner decision, 9 Dec 2026)", async () => {
    const { store, connect, send, kicked, kickedId, word } = await setUp();
    // A guest's resume token is in the hello sent to its own device; joining again with it takes the same seat.
    const resumeToken = (helloOf(kicked) as unknown as { resumeToken: string }).resumeToken;
    const again = connect();
    await send(again, { type: "join", name: "Sara", token: resumeToken });
    expect(helloOf(again).playerId).toBe(kickedId);
    await send(again, { type: "action", action: "guess", payload: { text: word } });
    expect(scoresOf(store)[kickedId]).toBe(1);
  });

  it("a player kicked mid-game cannot guess from their own old socket", async () => {
    const { store, send, kicked, kickedId, word } = await setUp();
    await send(kicked, { type: "action", action: "guess", payload: { text: word } });
    expect(kicked.sent.some((m) => m.type === "error" && m.message === "not_allowed")).toBe(true);
    expect(scoresOf(store)[kickedId] ?? 0).toBe(0);
  });
});
