import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act, hostView, parseConfig, playerView, setup, type WAIState } from "./index";
import { CARDS } from "./cards";

const ctx = { rng: createRng(7) };
const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
function start(n = 4, rounds = 2): WAIState {
  const r = setup(players(n), { rounds }, createRng(3));
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
const go = (s: WAIState, actor: string, isHost: boolean, action: string, payload?: unknown) => {
  const n = act(s, actor, isHost, action, payload, ctx);
  if (!n) throw new Error(`${actor} ${action} refused`);
  return n;
};

describe("cards", () => {
  it("every player gets a different card, and the cards are original (no duplicates)", () => {
    const s = start(5);
    expect(new Set(Object.values(s.cards).map((c) => c.ar)).size).toBe(5);
    expect(new Set(CARDS.map((c) => c.ar)).size).toBe(CARDS.length);
  });
  it("needs at least two players; settings are read safely", () => {
    expect(setup(players(1), { rounds: 3 }, createRng(1))).toEqual({ ok: false, error: "too_few_players" });
    expect(parseConfig({ rounds: 99 })).toEqual({ rounds: 10 });
  });
});

describe("secrecy", () => {
  it("a player never sees their own card; everyone else's card is visible to them", () => {
    const s = start(4);
    const v = playerView(s, "p0") as { me: unknown; cardsOfOthers: { id: string }[] };
    expect(JSON.stringify(v.cardsOfOthers)).not.toContain(s.cards["p0"].ar);
    expect(v.cardsOfOthers.map((c) => c.id).sort()).toEqual(["p1", "p2", "p3"]);
  });
  it("the TV never sees any card", () => {
    const s = start(4);
    for (const c of Object.values(s.cards)) expect(JSON.stringify(hostView(s))).not.toContain(c.ar);
  });
});

describe("rounds", () => {
  it("a right guess scores a point and starts a new round with new cards", () => {
    let s = go(start(4), "p1", false, "know");
    const before = s.cards;
    s = go(s, "tv", true, "judge", { correct: true });
    expect(s.scores["p1"]).toBe(1);
    expect(s.round).toBe(2);
    expect(s.cards).not.toEqual(before);
  });
  it("a wrong guess puts that player out for the round", () => {
    let s = go(start(4), "p1", false, "know");
    s = go(s, "tv", true, "judge", { correct: false });
    expect(s.out).toEqual(["p1"]);
    expect(() => go(s, "p1", false, "know")).toThrow();
    expect(s.scores["p1"]).toBe(0);
  });
  it("only one player can say 'I know' at a time", () => {
    const s = go(start(4), "p1", false, "know");
    expect(act(s, "p2", false, "know", undefined, ctx)).toBeNull();
  });
  it("only the host can judge, and the game ends after the set number of rounds", () => {
    let s = go(start(4, 1), "p1", false, "know");
    expect(act(s, "p1", false, "judge", { correct: true }, ctx)).toBeNull();
    s = go(s, "tv", true, "judge", { correct: true });
    expect(s.done).toBe(true);
    expect(hostView(s).winners).toEqual(["p1"]);
  });
});
