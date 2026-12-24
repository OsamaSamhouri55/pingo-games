import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act, hostView, parseConfig, playerView, setup, type HintState } from "./index";

const PLAYERS = [1, 2, 3, 4].map((i) => ({ id: `p${i}`, name: `P${i}` }));
const now = 0;
const start = (rounds = 2, seed = 9): HintState => {
  const r = setup({ players: PLAYERS, config: parseConfig({ rounds }), rng: createRng(seed) });
  if (!r.ok) throw new Error(r.error);
  return r.state;
};
const giversOf = (s: HintState) => PLAYERS.filter((p) => p.id !== s.rounds[0].guesserId).map((p) => p.id);

describe("one hint (تلميح واحد)", () => {
  it("needs at least three players", () => {
    expect(setup({ players: PLAYERS.slice(0, 2), config: parseConfig({}), rng: createRng(1) }).ok).toBe(false);
  });

  it("removes matching clues and clues equal to the word", () => {
    let s = start(1);
    const [a, b, c] = giversOf(s);
    const word = s.rounds[0].word;
    s = act({ state: s, actorId: a, isHost: false, action: "clue", payload: { text: "Sun" }, now })!;
    s = act({ state: s, actorId: b, isHost: false, action: "clue", payload: { text: "sun" }, now })!; // same as a after normalising: both removed
    s = act({ state: s, actorId: c, isHost: false, action: "clue", payload: { text: word.en }, now })!; // the word itself: removed
    s = act({ state: s, actorId: "host", isHost: true, action: "reveal", payload: {}, now })!;
    expect(s.rounds[0].shown).toEqual([]);
  });

  it("keeps clues that are unique", () => {
    let s = start(1);
    const [a, b] = giversOf(s);
    s = act({ state: s, actorId: a, isHost: false, action: "clue", payload: { text: "قمري" }, now })!;
    s = act({ state: s, actorId: b, isHost: false, action: "clue", payload: { text: "ليل" }, now })!;
    s = act({ state: s, actorId: "host", isHost: true, action: "reveal", payload: {}, now })!;
    expect(s.rounds[0].shown.sort()).toEqual(["ليل", "قمري"].sort());
  });

  it("refuses clues with spaces and from the guesser", () => {
    const s = start(1);
    const [a] = giversOf(s);
    expect(act({ state: s, actorId: a, isHost: false, action: "clue", payload: { text: "two words" }, now })).toBeNull();
    expect(act({ state: s, actorId: s.rounds[0].guesserId, isHost: false, action: "clue", payload: { text: "ok" }, now })).toBeNull();
  });

  it("each giver gives one clue per round", () => {
    let s = start(1);
    const [a] = giversOf(s);
    s = act({ state: s, actorId: a, isHost: false, action: "clue", payload: { text: "one" }, now })!;
    expect(act({ state: s, actorId: a, isHost: false, action: "clue", payload: { text: "two" }, now })).toBeNull();
  });

  it("scores a correct guess and finishes after the last round", () => {
    let s = start(1);
    s = act({ state: s, actorId: "host", isHost: true, action: "reveal", payload: {}, now })!;
    s = act({ state: s, actorId: s.rounds[0].guesserId, isHost: false, action: "guess", payload: { text: "قمر" }, now })!;
    s = act({ state: s, actorId: "host", isHost: true, action: "judge", payload: { correct: true }, now })!;
    expect(s.score).toBe(1);
    s = act({ state: s, actorId: "host", isHost: true, action: "next", payload: {}, now })!;
    expect(s.done).toBe(true);
  });

  it("keeps the word away from the guesser, and clues away from the TV until the reveal", () => {
    let s = start(1);
    const [a] = giversOf(s);
    const word = s.rounds[0].word.ar;
    s = act({ state: s, actorId: a, isHost: false, action: "clue", payload: { text: "secretclue" }, now })!;
    expect(JSON.stringify(hostView(s))).not.toContain("secretclue");
    expect(JSON.stringify(hostView(s))).not.toContain(word);
    expect(JSON.stringify(playerView(s, s.rounds[0].guesserId))).not.toContain(word);
    expect(JSON.stringify(playerView(s, a))).toContain(word);
  });
});

describe("settings: hints, guess time and two teams (design: setups, One Hint)", () => {
  const withCfg = (cfg: Record<string, unknown>, seed = 9) => {
    const r = setup({ players: PLAYERS, config: parseConfig(cfg), rng: createRng(seed) });
    if (!r.ok) throw new Error(r.error);
    return r.state;
  };
  const clued = (s: HintState, text: string) => {
    let st = s;
    for (const id of PLAYERS.map((p) => p.id).filter((id) => id !== st.rounds[0].guesserId)) {
      st = act({ state: st, actorId: id, isHost: false, action: "clue", payload: { text }, now })!;
    }
    return st;
  };
  it("reads the settings, with the design defaults (1 hint, 45 seconds, everyone together)", () => {
    expect(parseConfig({})).toMatchObject({ hints: 1, guessSeconds: 45, teams: 0 });
    expect(parseConfig({ hints: 9, guessSeconds: 5, teams: 3 })).toMatchObject({ hints: 1, guessSeconds: 45, teams: 0 });
  });
  it("gives as many clues per player as there are hints, then no more", () => {
    const s = withCfg({ rounds: 2, hints: 2 });
    const giver = PLAYERS.find((p) => p.id !== s.rounds[0].guesserId)!.id;
    const one = act({ state: s, actorId: giver, isHost: false, action: "clue", payload: { text: "alpha" }, now })!;
    const two = act({ state: one, actorId: giver, isHost: false, action: "clue", payload: { text: "beta" }, now })!;
    expect(act({ state: two, actorId: giver, isHost: false, action: "clue", payload: { text: "gamma" }, now })).toBeNull();
    expect((playerView(two, giver) as { me: { myClues: string[]; cluesLeft: number } }).me).toMatchObject({ myClues: ["alpha", "beta"], cluesLeft: 0 });
    expect(hostView(two).givers).toBe((PLAYERS.length - 1) * 2);
  });
  it("the guess timer starts at the reveal; running out is a wrong guess, only after the time", () => {
    const s = clued(withCfg({ rounds: 2, guessSeconds: 60 }), "word");
    const r = act({ state: s, actorId: "tv", isHost: true, action: "reveal", payload: {}, now: 1000 })!;
    expect(hostView(r).endsAt).toBe(1000 + 60_000);
    expect(act({ state: r, actorId: "tv", isHost: true, action: "timeout", payload: {}, now: 1000 + 30_000 })).toBeNull();
    const out = act({ state: r, actorId: "tv", isHost: true, action: "timeout", payload: {}, now: 1000 + 60_000 })!;
    expect(out.rounds[0].stage).toBe("judged");
    expect(out.rounds[0].correct).toBe(false);
    expect(out.score).toBe(0);
  });
  it("two teams: the guesser alternates between teams, and a right guess scores for the guesser's team", () => {
    const s = withCfg({ rounds: 2, teams: 2 });
    expect(s.teams).toHaveLength(2);
    const team0 = s.teams![0].members;
    const team1 = s.teams![1].members;
    expect(team0).toContain(s.rounds[0].guesserId);
    expect(team1).toContain(s.rounds[1].guesserId);
    const r = act({ state: clued(s, "word"), actorId: "tv", isHost: true, action: "reveal", payload: {}, now })!;
    const guessed = act({ state: r, actorId: s.rounds[0].guesserId, isHost: false, action: "guess", payload: { text: "word" }, now })!;
    const judged = act({ state: guessed, actorId: "tv", isHost: true, action: "judge", payload: { correct: true }, now })!;
    expect(judged.teams!.find((t) => t.members.includes(s.rounds[0].guesserId))!.score).toBe(1);
    expect(judged.teams!.find((t) => !t.members.includes(s.rounds[0].guesserId))!.score).toBe(0);
    expect(hostView(judged).teams).toHaveLength(2);
  });
  it("everyone plays together by default: no teams in the state", () => {
    expect(withCfg({ rounds: 2 }).teams).toBeUndefined();
    expect(hostView(withCfg({ rounds: 2 })).teams).toEqual([]);
  });
});
