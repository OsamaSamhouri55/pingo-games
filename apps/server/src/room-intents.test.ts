// QA probe (run 20261201-0145). Drives the Room Durable Object with an in-memory stand-in for the
// Durable Object state and D1. No dev server, no network. Each failing test is a proof of a defect.
import { describe, it, expect, beforeEach } from "vitest";

// Global the Workers runtime provides; only needed so the constructor can run under Node.
(globalThis as any).WebSocketRequestResponsePair ??= class {
  constructor(public req: string, public res: string) {}
};

const ROOM_PATH = "./room.ts";
const { Room } = (await import(ROOM_PATH)) as typeof import("./room");

class FakeWS {
  readyState = 1;
  att: unknown = null;
  sent: any[] = [];
  constructor(public label: string) {}
  serializeAttachment(a: unknown) { this.att = JSON.parse(JSON.stringify(a)); }
  deserializeAttachment() { return this.att; }
  send(s: string) { this.sent.push(JSON.parse(s)); }
  last(type: string) { return [...this.sent].reverse().find((m) => m.type === type); }
}

function fakeState() {
  const store = new Map<string, unknown>();
  const sockets: FakeWS[] = [];
  return {
    sockets,
    store,
    setWebSocketAutoResponse() {},
    waitUntil: () => {}, getWebSockets: () => sockets,
    acceptWebSocket() {},
    storage: {
      async get(k: string) { return store.has(k) ? structuredClone(store.get(k)) : undefined; },
      async put(k: any, v?: any) {
        if (typeof k === "object") for (const [kk, vv] of Object.entries(k)) store.set(kk, structuredClone(vv));
        else store.set(k, structuredClone(v));
      },
      async delete(k: string) { return store.delete(k); },
      async deleteAll() { store.clear(); },
      async setAlarm() {},
      async deleteAlarm() {},
    },
  };
}

// Minimal D1 stand-in: users table, seen_questions and saved_games.
function fakeDb() {
  const users = new Set<string>();
  const savedGames: any[] = [];
  const seen: [string, string][] = [];
  const prepare = (sql: string) => {
    let args: any[] = [];
    const stmt = {
      bind(...a: any[]) { args = a; return stmt; },
      async all() {
        if (sql.startsWith("SELECT id FROM users")) return { results: args.filter((id) => users.has(id)).map((id) => ({ id })) };
        if (sql.startsWith("SELECT question_id")) return { results: seen.filter(([u]) => args.includes(u)).map(([, q]) => ({ q })) };
        return { results: [] };
      },
      async run() {
        if (sql.startsWith("INSERT INTO saved_games")) savedGames.push({ game: args[1], roomCode: args[2] });
        if (sql.includes("seen_questions")) seen.push([args[0], args[1]]);
        // seen_games holds one row per player and game: the user id and the JSON list of question keys.
        if (sql.includes("INSERT INTO seen_games")) seen.push([args[0], args[2]]);
        return { success: true };
      },
      async first() { return null; },
    };
    return stmt;
  };
  return { DB: { prepare, batch: async (stmts: any[]) => { for (const s of stmts) await s.run(); return []; } } as any, users, savedGames, seen };
}

function setup() {
  const st = fakeState();
  const db = fakeDb();
  const room = new Room(st as any, { DB: db.DB });
  (room as any).roomCode = "QAZX";
  const connect = (userId: string, label: string) => {
    db.users.add(userId);
    const ws = new FakeWS(label);
    ws.serializeAttachment({ playerId: null, userId });
    st.sockets.push(ws);
    return ws;
  };
  const send = (ws: FakeWS, msg: unknown) => room.webSocketMessage(ws as any, JSON.stringify(msg));
  const lobby = () => (room as any).lobby as { hostId: string | null; players: { playerId: string; name: string }[] };
  return { room, st, db, connect, send, lobby };
}

const uid = () => crypto.randomUUID();

describe("room: intents from a socket that has not joined", () => {
  it("refuses host commands from a socket that never joined (control)", async () => {
    const { connect, send, lobby } = setup();
    const a = connect(uid(), "A");
    await send(a, { type: "join", name: "Alice" });
    const c = connect(uid(), "C");
    await send(c, { type: "host", command: "kick", playerId: lobby().players[0].playerId });
    expect(c.last("error")?.message).toBe("not_joined");
    expect(lobby().players.length).toBe(1);
  });
});

describe("room: joins, reconnects and early actions (QA-010)", () => {
  it("a guest who reconnects with their resume token gets the same seat back", async () => {
    const { st, send, lobby } = setup();
    // A guest (no account): the Room issues a resume secret for the seat (SEC-012).
    const guest = (label: string) => {
      const ws = new FakeWS(label);
      ws.serializeAttachment({ playerId: null, userId: null });
      st.sockets.push(ws);
      return ws;
    };
    const a = guest("A");
    await send(a, { type: "join", name: "Alice" });
    const hello = a.last("hello") as { playerId: string; resumeToken?: string };
    expect(hello.resumeToken).toBeTruthy();

    const again = guest("A2");
    await send(again, { type: "join", name: "Alice", token: hello.resumeToken });
    const back = again.last("hello") as { playerId: string; rejoined: boolean };
    expect(back.playerId).toBe(hello.playerId);
    expect(back.rejoined).toBe(true);
    expect(lobby().players.length).toBe(1);
  });

  it("a second join from the same socket does not add a second player", async () => {
    const { connect, send, lobby } = setup();
    const a = connect(uid(), "A");
    await send(a, { type: "join", name: "Alice" });
    await send(a, { type: "join", name: "Alice again" });
    expect(lobby().players.length).toBe(1);
  });

  it("an action before any game starts is refused and changes nothing", async () => {
    const { connect, send, lobby } = setup();
    const a = connect(uid(), "A");
    await send(a, { type: "join", name: "Alice" });
    await send(a, { type: "action", action: "startVote" });
    expect(a.last("error")).toBeDefined();
    expect(lobby().players.length).toBe(1);
  });
});

describe("room: watch intent (screen role)", () => {
  // Regression: any signed-in socket that knows the room code can send {type:"watch"} and be treated as the
  // room's screen (isHost = true, hostView). Expected: only the device that created the room may claim the screen.
  it("does not let a signed-in outsider claim the host role with watch + claimHost", async () => {
    const { connect, send, lobby } = setup();
    const a = connect(uid(), "A");
    await send(a, { type: "join", name: "Alice" });
    const b = connect(uid(), "B");
    await send(b, { type: "join", name: "Bob" });
    const realHost = lobby().hostId;

    const outsider = connect(uid(), "C");
    await send(outsider, { type: "watch", token: crypto.randomUUID(), claimHost: true });

    expect(lobby().hostId).toBe(realHost);
  });

  it("does not let a joined player turn their phone into the screen and end a game they did not start", async () => {
    const { connect, send, lobby } = setup();
    const a = connect(uid(), "A");
    await send(a, { type: "join", name: "Alice" });
    const b = connect(uid(), "B");
    await send(b, { type: "join", name: "Bob" });
    const c = connect(uid(), "C");
    await send(c, { type: "join", name: "Cara" });
    const d = connect(uid(), "D");
    await send(d, { type: "join", name: "Dina" });
    await send(a, { type: "start", game: "dakheel", config: {} });
    expect(a.last("error")).toBeUndefined();

    // Bob is a phone player, not the host. He sends watch (no claimHost), then tries to end the host's game.
    // Expected: refused with not_allowed.
    await send(b, { type: "watch", token: crypto.randomUUID() });
    await send(b, { type: "endGame" });
    expect(b.last("error")?.message).toBe("not_allowed");
    expect(lobby().players.length).toBe(4);
  });

  it("does not let an outsider end a game that a host started", async () => {
    const { connect, send, lobby } = setup();
    const a = connect(uid(), "A");
    await send(a, { type: "join", name: "Alice" });
    const b = connect(uid(), "B");
    await send(b, { type: "join", name: "Bob" });
    const c = connect(uid(), "C");
    await send(c, { type: "join", name: "Cara" });
    const d = connect(uid(), "D");
    await send(d, { type: "join", name: "Dina" });
    await send(a, { type: "start", game: "dakheel", config: {} });
    expect(a.last("error")).toBeUndefined();

    // An outsider with the room code (never joined) opens a screen session and ends the host's game.
    const outsider = connect(uid(), "E");
    await send(outsider, { type: "watch", token: crypto.randomUUID() });
    await send(outsider, { type: "endGame" });
    expect(outsider.last("error")?.message).toBe("not_allowed");
    expect(lobby().players.length).toBe(4);
  });
});

describe("room: game end is recorded", () => {
  // BIZ-016 (owner decision): questions shown in a game the host ends early count as seen for signed-in players.
  it("BIZ-016: ending a game early marks the questions it used as seen for signed-in players", async () => {
    const { connect, send, db } = setup();
    const a = connect(uid(), "A");
    await send(a, { type: "join", name: "Alice" });
    const b = connect(uid(), "B");
    await send(b, { type: "join", name: "Bob" });
    const c = connect(uid(), "C");
    await send(c, { type: "join", name: "Cara" });
    const d = connect(uid(), "D");
    await send(d, { type: "join", name: "Dina" });
    await send(a, { type: "start", game: "seenJeem", config: { doubles: 0 } });
    expect(a.last("error")).toBeUndefined();
    await send(a, { type: "endGame" });
    expect(db.seen.length).toBeGreaterThan(0);
    const keys = JSON.parse(db.seen[0][1] as string) as string[];
    expect(keys.length).toBeGreaterThan(0);
  });

  // Regression: room.ts gameDone() has no case for "dakheel" or "mafia" (human narrator), so their
  // finished games are never saved to saved_games and never mark questions as seen for logged-in players.
  it("saves a finished Dakheel game to history", async () => {
    const { connect, send, db } = setup();
    const a = connect(uid(), "A");
    await send(a, { type: "join", name: "Alice" });
    const b = connect(uid(), "B");
    await send(b, { type: "join", name: "Bob" });
    const c = connect(uid(), "C");
    await send(c, { type: "join", name: "Cara" });
    await send(a, { type: "start", game: "dakheel", config: {} });
    expect(a.last("error")).toBeUndefined();
    await send(a, { type: "action", action: "startVote" });
    await send(a, { type: "action", action: "reveal" });
    expect(a.last("error")).toBeUndefined();
    expect(db.savedGames.length).toBe(1);
  });

  it("saves a finished human-narrated Mafia game to history", async () => {
    const { connect, send, db, lobby } = setup();
    const a = connect(uid(), "A");
    await send(a, { type: "join", name: "Alice" });
    const b = connect(uid(), "B");
    await send(b, { type: "join", name: "Bob" });
    const c = connect(uid(), "C");
    await send(c, { type: "join", name: "Cara" });
    const d = connect(uid(), "D");
    await send(d, { type: "join", name: "Dina" });
    const e = connect(uid(), "E");
    await send(e, { type: "join", name: "Eman" });
    const narrator = lobby().players[0].playerId;
    await send(a, { type: "start", game: "mafia", config: { counts: { mafia: 1 }, narratorId: narrator } });
    expect(a.last("error")).toBeUndefined();
    await send(a, { type: "action", action: "end" });
    expect(db.savedGames.length).toBe(1);
  });
});

describe("room: one message per update for protocol 2 (PERF-014)", () => {
  it("a protocol 2 socket gets one room message per update and no separate lobby or game", async () => {
    const { st, send } = setup();
    const v2 = new FakeWS("v2");
    v2.serializeAttachment({ playerId: null, userId: null, proto: 2 });
    st.sockets.push(v2);
    const a = new FakeWS("A");
    a.serializeAttachment({ playerId: null, userId: null, proto: 2 });
    st.sockets.push(a);
    await send(a, { type: "join", name: "Alice" });
    const sentBefore = v2.sent.length;
    await send(a, { type: "join", name: "Alice again" });
    const newMsgs = v2.sent.slice(sentBefore).map((m) => m.type);
    expect(newMsgs).toEqual(["room"]);
  });

  it("a protocol 1 socket still gets the lobby and game messages", async () => {
    const { st, send } = setup();
    const old = new FakeWS("old");
    old.serializeAttachment({ playerId: null, userId: null, proto: 1 });
    st.sockets.push(old);
    const a = new FakeWS("A");
    a.serializeAttachment({ playerId: null, userId: null, proto: 2 });
    st.sockets.push(a);
    await send(a, { type: "join", name: "Alice" });
    const types = old.sent.map((m) => m.type);
    expect(types).toContain("lobby");
    expect(types).toContain("game");
    expect(types).not.toContain("room");
  });
});

