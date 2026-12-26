// Late joiners (owner question, 26 Dec 2026). A player who joins after a game has started is not seated in it.
// The progress note listed "a late joiner can still get the game's own host-view fallback" as open. This checks it:
//   1. Every game, through its adapter: a late joiner's view holds nothing that every seated player cannot already see.
//      That covers both leaks: text only some players see (their role, their word), and text only the host screen gets.
//   2. The real Room: a phone that joins mid-game gets its own view, never the TV's when the TV's holds more, and a second
//      screen without the host token gets no game view at all.
import { beforeAll, describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { PLAYABLE_CATEGORIES } from "@pingo/game-board-quiz";
import { REGISTRY, warmGame } from "../games";
import { Room } from "../room";

type GameId = keyof typeof REGISTRY;
type Adapter = {
  setup: (i: unknown) => { ok: true; game: unknown } | { ok: false; error: string };
  playerView: (g: unknown, p: string) => unknown;
  hostView: (g: unknown) => unknown;
};

const LATE = "joined-after-the-start";
const SIZES = [6, 5, 4, 3];
const CONFIG: Partial<Record<GameId, unknown>> = {
  mafia: { counts: { mafia: 2, sheikh: 1 }, narratorId: "p0" },
  mafiaApp: { mode: "app", counts: { mafia: 2, sheikh: 1 } },
  boardQuiz: { categories: PLAYABLE_CATEGORIES.slice(0, 6), names: ["أ", "ب"], answerSeconds: 30 },
};

// Every string of length 3 or more in a JSON value. Short tokens (seat ids, numbers, flags) are skipped.
function strings(value: unknown, out = new Set<string>()): Set<string> {
  if (typeof value === "string") { if (value.length >= 3) out.add(value); }
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => strings(v, out));
  return out;
}

function startWith(id: GameId): { game: unknown; seated: string[] } {
  const adapter = (id === "mafiaApp" ? REGISTRY.mafia : REGISTRY[id]) as unknown as Adapter;
  let last = "";
  for (const n of SIZES) {
    const players = Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
    const r = adapter.setup({ players, config: CONFIG[id] ?? {}, rng: createRng(7), now: 0, seen: new Set() });
    if (r.ok) return { game: r.game, seated: players.map((p) => p.id) };
    last = r.error;
  }
  throw new Error(`${id} did not start with 3 to 6 players: ${last}`);
}

describe("a late joiner sees nothing every seated player cannot already see", () => {
  for (const id of Object.keys(REGISTRY) as GameId[]) {
    it(id, async () => {
      await warmGame(id);
      const adapter = REGISTRY[id] as unknown as Adapter;
      const { game, seated } = startWith(id);
      const views = seated.map((p) => strings(adapter.playerView(game, p)));
      const everyone = [...views[0]].filter((s) => views.every((v) => v.has(s)));
      // A view's own markers are not information about the game: its kind, and the viewer's own id.
      const allowed = new Set([...everyone, "table", "player", "watch", LATE]);
      const late = [...strings(adapter.playerView(game, LATE))].filter((s) => !allowed.has(s));
      expect(late).toEqual([]);
    });
  }

  // Human-narrated Mafia gives a late joiner its host view on purpose ("watch only"). That is safe only while the host
  // view holds nothing more than a seated player sees. Roles join the host view when the game ends, when they are public.
  it("mafia: the host view a late joiner gets holds no role before the game ends", () => {
    const { game } = startWith("mafia");
    const view = REGISTRY.mafia.playerView(game as never, LATE);
    expect(view).toEqual(REGISTRY.mafia.hostView(game as never));
    expect(JSON.stringify(view)).not.toMatch(/"role"/);
  });
});

// ---- the real Room, on a storage stand-in (the same harness as sec-017-kicked-player.test.ts) ----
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
  (room as unknown as { roomCode: string }).roomCode = "LATE";
  const connect = () => { const ws = new FakeSocket(); ws.serializeAttachment({ playerId: null, userId: null }); sockets.push(ws); return ws; };
  const send = (ws: FakeSocket, msg: object) => room.webSocketMessage(ws as never, JSON.stringify(msg));
  return { store, connect, send };
}

const lastView = (ws: FakeSocket) => ([...ws.sent].reverse().find((m) => m.type === "game" || m.type === "room") as { view?: unknown } | undefined)?.view ?? null;
const helloOf = (ws: FakeSocket) => ws.sent.find((m) => m.type === "hello") as { playerId: string };

async function roomWithTv(game: string, config: (ids: string[]) => object) {
  const r = makeRoom();
  const tv = r.connect();
  await r.send(tv, { type: "watch", token: crypto.randomUUID(), claimHost: true });
  const phones: FakeSocket[] = [];
  for (const name of ["Ali", "Sara", "Omar", "Lina", "Basel"]) {
    const p = r.connect(); await r.send(p, { type: "join", name }); phones.push(p);
  }
  await r.send(tv, { type: "start", game, config: config(phones.map((p) => helloOf(p).playerId)) });
  expect(r.store.get("game"), `${game} started; TV errors: ${JSON.stringify(tv.sent.filter((m) => m.type === "error"))}`).toBeTruthy();
  const late = r.connect();
  await r.send(late, { type: "join", name: "Late" });
  const otherScreen = r.connect();
  await r.send(otherScreen, { type: "watch", token: crypto.randomUUID() });
  // One more broadcast, so every socket holds the latest frame.
  await r.send(tv, { type: "ping" }).catch(() => {});
  return { ...r, tv, phones, late, otherScreen };
}

describe("the Room: a phone that joins after the game started", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("Al-Dakheel: the late phone gets the public player view, not the TV's spy count, votes or word", async () => {
    const { tv, late, otherScreen } = await roomWithTv("dakheel", () => ({}));
    const tvView = lastView(tv) as Record<string, unknown>;
    const lateView = lastView(late) as Record<string, unknown>;
    expect(tvView).toHaveProperty("spyCount");
    expect(lateView).toBeTruthy();
    expect(lateView).not.toEqual(tvView);
    expect(lateView).not.toHaveProperty("spyCount");
    expect(lateView).not.toHaveProperty("word");
    expect(JSON.stringify(lateView)).not.toContain('"voted"');
    expect(lastView(otherScreen)).toBeNull();
  });

  it("Mafia with a human narrator: the late phone watches the table and sees no role", async () => {
    const { tv, late, otherScreen } = await roomWithTv("mafia", (ids) => ({ counts: { mafia: 1 }, narratorId: ids[0] }));
    const lateView = lastView(late) as Record<string, unknown>;
    expect(lateView).toBeTruthy();
    expect(lateView.kind).toBe("table");
    expect(lateView).toEqual(lastView(tv));
    expect(JSON.stringify(lateView)).not.toMatch(/"role"/);
    expect(lastView(otherScreen)).toBeNull();
  });
});
