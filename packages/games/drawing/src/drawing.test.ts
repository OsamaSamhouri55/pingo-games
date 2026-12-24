import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act as actImpl, hostView, MAX_POINTS_PER_ROUND, parseConfig, playerView, setup as setupImpl, type DrawState } from "./index";
// Local wrappers (ARCH-018): the tests keep their positional calls; the package takes one object.
type SetupArgs = Parameters<typeof setupImpl>[0];
const setup = (players: SetupArgs["players"], config: SetupArgs["config"], rng: SetupArgs["rng"], now: SetupArgs["now"], avoid?: SetupArgs["avoid"]) => setupImpl({ players, config, rng, now, avoid });
type ActArgs = Parameters<typeof actImpl>[0];
const act = (state: ActArgs["state"], actor: ActArgs["actorId"], isHost: ActArgs["isHost"], action: ActArgs["action"], payload: ActArgs["payload"], ctx: Omit<ActArgs, "state" | "actorId" | "isHost" | "action" | "payload">) => actImpl({ state, actorId: actor, isHost, action, payload, ...ctx });

const ctx = { now: 1000 };
const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
function start(n = 3, rounds = 1): DrawState {
  const r = setup(players(n), { rounds, seconds: 90 }, createRng(5), 1000);
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
const go = (s: DrawState, actor: string, isHost: boolean, action: string, payload?: unknown) => {
  const n = act(s, actor, isHost, action, payload, ctx);
  if (!n) throw new Error(`${actor} ${action} refused`);
  return n;
};

describe("secrecy", () => {
  it("only the drawer sees the word; guessers and the TV never do", () => {
    const s = start();
    const d = s.order[0];
    expect((playerView(s, d) as { word: unknown }).word).not.toBeNull();
    for (const p of s.players.filter((x) => x.id !== d)) expect((playerView(s, p.id) as { word: unknown }).word).toBeNull();
    expect(JSON.stringify(hostView(s))).not.toContain(s.word!.en);
  });
});

describe("drawing", () => {
  it("only the drawer's strokes are accepted", () => {
    const s = start();
    const d = s.order[0];
    const other = s.players.find((p) => p.id !== d)!.id;
    expect(act(s, other, false, "stroke", { points: [[0.1, 0.1], [0.2, 0.2]] }, ctx)).toBeNull();
    const drawn = go(s, d, false, "stroke", { points: [[0.1, 0.1], [0.2, 0.2]] });
    expect(drawn.strokes).toHaveLength(1);
  });
  it("rejects malformed strokes", () => {
    const s = start();
    expect(act(s, s.order[0], false, "stroke", { points: [[2, 0.5], [0.1, 0.1]] }, ctx)).toBeNull();
    expect(act(s, s.order[0], false, "stroke", { points: [[0.1, 0.1]] }, ctx)).toBeNull();
  });
  it("a correct guess scores for the guesser and the drawer, then the next player draws", () => {
    const s = start();
    const d = s.order[0];
    const g = s.players.find((p) => p.id !== d)!.id;
    const after = go(s, g, false, "guess", { text: s.word!.ar });
    expect(after.scores[g]).toBe(1);
    expect(after.scores[d]).toBe(1);
    expect(after.turnIndex).toBe(1);
  });
  it("a wrong guess scores nothing and the turn stays", () => {
    const s = start();
    const g = s.players.find((p) => p.id !== s.order[0])!.id;
    const after = go(s, g, false, "guess", { text: "shouldnotmatch" });
    expect(after.scores[g]).toBe(0);
    expect(after.turnIndex).toBe(0);
    expect(after.guesses).toHaveLength(1);
  });
  it("the drawer cannot guess their own word", () => {
    const s = start();
    expect(act(s, s.order[0], false, "guess", { text: s.word!.ar }, ctx)).toBeNull();
  });
  it("the game ends after every player has drawn the set number of rounds", () => {
    let s = start(2, 1);
    s = go(s, "tv", true, "skip");
    s = go(s, "tv", true, "skip");
    expect(s.done).toBe(true);
  });
  it("reads settings safely", () => {
    expect(parseConfig({ rounds: 99, seconds: 1 })).toMatchObject({ rounds: 10, seconds: 30 });
  });
});

describe("category (design: setups, Drawing)", () => {
  it("reads the category safely, and draws the chosen category's words first", async () => {
    const { parseConfig } = await import("./index");
    const start = setup;
    expect(parseConfig({}).category).toBe("all");
    expect(parseConfig({ category: "food" }).category).toBe("food");
    expect(parseConfig({ category: "space" }).category).toBe("all");
    const four = [1, 2, 3, 4].map((i) => ({ id: `p${i}`, name: `P${i}` }));
    const r = start(four, parseConfig({ category: "animals", rounds: 2 }), createRng(4), 0);
    if (!r.ok) throw new Error(r.error);
    expect(r.state.word?.category).toBe("animals");
    expect(r.state.deck.slice(0, 7).every((w) => w.category === "animals")).toBe(true);
  });
});

describe("pen colours and undo (design: drawing)", () => {
  it("keeps a chosen colour, falls back to ink for anything else, and only the drawer can undo", async () => {
    const { parseConfig } = await import("./index");
    const start = setup;
    const move = act;
    const four = [1, 2, 3, 4].map((i) => ({ id: `p${i}`, name: `P${i}` }));
    const r = start(four, parseConfig({}), createRng(4), 0);
    if (!r.ok) throw new Error(r.error);
    let s = r.state;
    const drawer = s.order[s.turnIndex];
    const other = four.find((p) => p.id !== drawer)!.id;
    const line = [[0.1, 0.1], [0.5, 0.5]];
    s = move(s, drawer, false, "stroke", { points: line, color: "red" }, { now: 0 })!;
    s = move(s, drawer, false, "stroke", { points: line, color: "purple" }, { now: 0 })!;
    expect(s.strokes.map((x) => x.color)).toEqual(["red", "ink"]);
    expect(move(s, other, false, "undo", {}, { now: 0 })).toBeNull();
    s = move(s, drawer, false, "undo", {}, { now: 0 })!;
    expect(s.strokes).toHaveLength(1);
  });
});

describe("hint at half time (design: setups, Drawing)", () => {
  const ps = [1, 2, 3].map((i) => ({ id: `q${i}`, name: `Q${i}` }));
  const begin = (cfg: Record<string, unknown> = {}) => {
    const r = setup(ps, parseConfig({ rounds: 1, seconds: 60, ...cfg }), createRng(5), 1000);
    if (!r.ok) throw new Error(r.error);
    return r.state;
  };
  it("the hint defaults on and opens only after half the time, for the host, once", () => {
    const s = begin();
    expect(parseConfig({}).hint).toBe(true);
    expect(hostView(s).hintAt).toBe(1000 + 30_000);
    expect(act(s, "tv", true, "hint", {}, { now: 1000 + 10_000 })).toBeNull();
    const open = act(s, "tv", true, "hint", {}, { now: 1000 + 30_000 })!;
    expect(hostView(open).hint).toBe(s.word!.ar.charAt(0));
    expect(act(open, "tv", true, "hint", {}, { now: 1000 + 40_000 })).toBeNull();
    expect(act(s, ps[0].id, false, "hint", {}, { now: 1000 + 30_000 })).toBeNull();
  });
  it("the hint reaches the guessers; the setting off means no hint", () => {
    const open = act(begin(), "tv", true, "hint", {}, { now: 1000 + 30_000 })!;
    const drawer = open.order[open.turnIndex];
    const guesser = ps.find((p) => p.id !== drawer)!.id;
    expect((playerView(open, guesser) as { hint: string | null }).hint).toBe(open.word!.ar.charAt(0));
    const off = begin({ hint: false });
    expect(act(off, "tv", true, "hint", {}, { now: 1000 + 40_000 })).toBeNull();
  });
});

// ARCH-029: a round stores at most MAX_POINTS_PER_ROUND points, so one saved game snapshot stays small.
describe("stroke budget (ARCH-029)", () => {
  it("refuses a stroke that would take the round past the point budget", () => {
    let s = start();
    const d = s.order[0];
    const line: [number, number][] = Array.from({ length: 500 }, (_, i) => [i / 1000, 0.5]);
    for (let i = 0; i < MAX_POINTS_PER_ROUND / 500; i++) s = go(s, d, false, "stroke", { points: line });
    expect(act(s, d, false, "stroke", { points: line }, ctx)).toBeNull();
  });
});
