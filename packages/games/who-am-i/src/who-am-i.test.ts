import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act, hostView, parseConfig, playerView, setup, type WAIState } from "./index";
import { CARDS } from "./cards";

const ctx = { rng: createRng(7) };
const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
function start(n = 4, rounds = 2): WAIState {
  const r = setup({ players: players(n), config: { rounds }, rng: createRng(3) });
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
const go = (s: WAIState, actor: string, isHost: boolean, action: string, payload?: unknown) => {
  const n = act({ state: s, actorId: actor, isHost, action, payload, ...(ctx) });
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
    expect(setup({ players: players(1), config: { rounds: 3 }, rng: createRng(1) })).toEqual({ ok: false, error: "too_few_players" });
    expect(parseConfig({ rounds: 99 }).rounds).toBe(10);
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
    expect(act({ state: s, actorId: "p2", isHost: false, action: "know", payload: undefined, ...(ctx) })).toBeNull();
  });
  it("only the host can judge, and the game ends after the set number of rounds", () => {
    let s = go(start(4, 1), "p1", false, "know");
    expect(act({ state: s, actorId: "p1", isHost: false, action: "judge", payload: { correct: true }, ...(ctx) })).toBeNull();
    s = go(s, "tv", true, "judge", { correct: true });
    expect(s.done).toBe(true);
    expect(hostView(s).winners).toEqual(["p1"]);
  });
});

describe("settings (design: setups, Who am I)", () => {
  const four = [1, 2, 3, 4].map((i) => ({ id: `p${i}`, name: `P${i}` }));
  it("reads rounds, category and guess time with the defaults", async () => {
    const { parseConfig } = await import("./index");
    expect(parseConfig({})).toEqual({ rounds: 3, category: "all", guessSeconds: 45, askMode: "aloud", questions: 5, teamHint: true });
    expect(parseConfig({ category: "places", guessSeconds: 500 })).toEqual({ rounds: 3, category: "places", guessSeconds: 120, askMode: "aloud", questions: 5, teamHint: true });
    expect(parseConfig({ category: "aliens" }).category).toBe("all");
  });
  it("deals only cards from the chosen category", async () => {
    const { parseConfig } = await import("./index");
    const r = setup({ players: four, config: parseConfig({ category: "animals" }), rng: createRng(5) });
    if (!r.ok) throw new Error(r.error);
    expect(Object.values(r.state.cards).every((c) => c.category === "animals")).toBe(true);
  });
  it("running out of guess time counts as a wrong guess, but only once the time is up", async () => {
    const { parseConfig } = await import("./index");
    const r = setup({ players: four, config: parseConfig({ guessSeconds: 30 }), rng: createRng(5) });
    if (!r.ok) throw new Error(r.error);
    const rng = createRng(9);
    const s = act({ state: r.state, actorId: "p1", isHost: false, action: "know", payload: {}, rng, now: 1000 })!;
    expect(s.guessEndsAt).toBe(31_000);
    expect(act({ state: s, actorId: "tv", isHost: true, action: "timeout", payload: {}, rng, now: 10_000 })).toBeNull();
    const after = act({ state: s, actorId: "tv", isHost: true, action: "timeout", payload: {}, rng, now: 31_000 })!;
    expect(after.out).toContain("p1");
    expect(after.guesser).toBeNull();
  });
});

describe("typed questions and guesses (ask mode: typed)", () => {
  const three = [1, 2, 3].map((i) => ({ id: `p${i}`, name: `P${i}` }));
  const begin = () => {
    const r = setup({ players: three, config: parseConfig({ askMode: "typed" }), rng: createRng(6) });
    if (!r.ok) throw new Error(r.error);
    return r.state;
  };
  const rng = createRng(1);
  it("a question goes to one player, who answers yes or no; it shows on the TV", () => {
    let s = begin();
    s = act({ state: s, actorId: "p1", isHost: false, action: "ask", payload: { to: "p2", text: "Am I an animal?" }, rng, now: 0 })!;
    expect((playerView(s, "p2") as WAIPlayerViewLike).askedMe).toEqual({ from: "P1", text: "Am I an animal?" });
    expect(act({ state: s, actorId: "p1", isHost: false, action: "ask", payload: { to: "p3", text: "Again?" }, rng, now: 0 })).toBeNull(); // one open question
    s = act({ state: s, actorId: "p2", isHost: false, action: "answer", payload: { yes: false }, rng, now: 0 })!;
    expect(hostView(s).questions).toEqual([{ from: "P1", to: "P2", text: "Am I an animal?", answer: "no" }]);
  });
  it("a typed guess is checked against the guesser's own card", () => {
    let s = begin();
    s = act({ state: s, actorId: "p1", isHost: false, action: "know", payload: {}, rng, now: 0 })!;
    const card = s.cards.p1;
    const right = act({ state: s, actorId: "p1", isHost: false, action: "guess", payload: { text: card.en }, rng, now: 0 })!;
    expect(right.scores.p1).toBe(1);
    expect(hostView(right).lastGuess?.correct).toBe(true);
    const wrong = act({ state: s, actorId: "p1", isHost: false, action: "guess", payload: { text: "zzzz" }, rng, now: 0 })!;
    expect(wrong.out).toContain("p1");
  });
  it("out-loud mode refuses typed questions and guesses", () => {
    const r = setup({ players: three, config: parseConfig({}), rng: createRng(6) });
    if (!r.ok) throw new Error(r.error);
    expect(act({ state: r.state, actorId: "p1", isHost: false, action: "ask", payload: { to: "p2", text: "x" }, rng, now: 0 })).toBeNull();
  });
});
type WAIPlayerViewLike = { askedMe: { from: string; text: string } | null };

describe("questions per card and team hint (design: setups, Who am I)", () => {
  const ps = [1, 2, 3].map((i) => ({ id: `w${i}`, name: `W${i}` }));
  const begin = (cfg: Record<string, unknown> = {}) => {
    const r = setup({ players: ps, config: parseConfig({ rounds: 2, ...cfg }), rng: createRng(6) });
    if (!r.ok) throw new Error(r.error);
    return r.state;
  };
  it("parses the questions limit (3 or 5) and the team hint switch", () => {
    expect(parseConfig({ questions: 3 }).questions).toBe(3);
    expect(parseConfig({ questions: 9 }).questions).toBe(5);
    expect(parseConfig({ teamHint: false }).teamHint).toBe(false);
  });
  it("each player may ask only the set number of questions about their card, counted out loud", () => {
    let s = begin({ questions: 3 });
    for (let i = 0; i < 3; i++) s = act({ state: s, actorId: "w1", isHost: false, action: "tally", payload: {}, ...(ctx) })!;
    expect(act({ state: s, actorId: "w1", isHost: false, action: "tally", payload: {}, ...(ctx) })).toBeNull();
    expect((playerView(s, "w1") as { me: { questionsLeft: number } }).me.questionsLeft).toBe(0);
    expect((playerView(s, "w2") as { me: { questionsLeft: number } }).me.questionsLeft).toBe(3);
  });
  it("the question count resets when new cards are dealt (after a judged guess)", () => {
    let s = begin({ questions: 3 });
    s = act({ state: s, actorId: "w1", isHost: false, action: "tally", payload: {}, ...(ctx) })!;
    s = act({ state: s, actorId: "w2", isHost: false, action: "know", payload: {}, ...(ctx) })!;
    s = act({ state: s, actorId: "tv", isHost: true, action: "judge", payload: { correct: true }, ...(ctx) })!;
    expect(s.asked).toEqual({});
    expect((playerView(s, "w1") as { me: { questionsLeft: number } }).me.questionsLeft).toBe(3);
  });
  it("a team hint goes to the card holder only, once per card; off means no hints", () => {
    const s = begin();
    const holder = ps[0].id;
    const hinted = act({ state: s, actorId: ps[1].id, isHost: false, action: "hint", payload: { to: holder, text: "vehicle" }, ...(ctx) })!;
    expect((playerView(hinted, holder) as { me: { hints: string[] } }).me.hints).toEqual(["vehicle"]);
    expect((playerView(hinted, ps[2].id) as { me: { hints: string[] } }).me.hints).toEqual([]);
    expect(act({ state: hinted, actorId: ps[2].id, isHost: false, action: "hint", payload: { to: holder, text: "again" }, ...(ctx) })).toBeNull();
    expect(act({ state: s, actorId: holder, isHost: false, action: "hint", payload: { to: holder, text: "self" }, ...(ctx) })).toBeNull();
    expect(act({ state: begin({ teamHint: false }), actorId: ps[1].id, isHost: false, action: "hint", payload: { to: holder, text: "vehicle" }, ...(ctx) })).toBeNull();
  });
});
