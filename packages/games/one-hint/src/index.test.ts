import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act, hostView, parseConfig, playerView, setup, type HintState } from "./index";

const PLAYERS = [1, 2, 3, 4].map((i) => ({ id: `p${i}`, name: `P${i}` }));
const now = 0;
const start = (rounds = 2, seed = 9): HintState => {
  const r = setup(PLAYERS, parseConfig({ rounds }), createRng(seed));
  if (!r.ok) throw new Error(r.error);
  return r.state;
};
const giversOf = (s: HintState) => PLAYERS.filter((p) => p.id !== s.rounds[0].guesserId).map((p) => p.id);

describe("one hint (تلميح واحد)", () => {
  it("needs at least three players", () => {
    expect(setup(PLAYERS.slice(0, 2), parseConfig({}), createRng(1)).ok).toBe(false);
  });

  it("removes matching clues and clues equal to the word", () => {
    let s = start(1);
    const [a, b, c] = giversOf(s);
    const word = s.rounds[0].word;
    s = act(s, a, false, "clue", { text: "Sun" }, { now })!;
    s = act(s, b, false, "clue", { text: "sun" }, { now })!; // same as a after normalising: both removed
    s = act(s, c, false, "clue", { text: word.en }, { now })!; // the word itself: removed
    s = act(s, "host", true, "reveal", {}, { now })!;
    expect(s.rounds[0].shown).toEqual([]);
  });

  it("keeps clues that are unique", () => {
    let s = start(1);
    const [a, b] = giversOf(s);
    s = act(s, a, false, "clue", { text: "قمري" }, { now })!;
    s = act(s, b, false, "clue", { text: "ليل" }, { now })!;
    s = act(s, "host", true, "reveal", {}, { now })!;
    expect(s.rounds[0].shown.sort()).toEqual(["ليل", "قمري"].sort());
  });

  it("refuses clues with spaces and from the guesser", () => {
    const s = start(1);
    const [a] = giversOf(s);
    expect(act(s, a, false, "clue", { text: "two words" }, { now })).toBeNull();
    expect(act(s, s.rounds[0].guesserId, false, "clue", { text: "ok" }, { now })).toBeNull();
  });

  it("each giver gives one clue per round", () => {
    let s = start(1);
    const [a] = giversOf(s);
    s = act(s, a, false, "clue", { text: "one" }, { now })!;
    expect(act(s, a, false, "clue", { text: "two" }, { now })).toBeNull();
  });

  it("scores a correct guess and finishes after the last round", () => {
    let s = start(1);
    s = act(s, "host", true, "reveal", {}, { now })!;
    s = act(s, s.rounds[0].guesserId, false, "guess", { text: "قمر" }, { now })!;
    s = act(s, "host", true, "judge", { correct: true }, { now })!;
    expect(s.score).toBe(1);
    s = act(s, "host", true, "next", {}, { now })!;
    expect(s.done).toBe(true);
  });

  it("keeps the word away from the guesser, and clues away from the TV until the reveal", () => {
    let s = start(1);
    const [a] = giversOf(s);
    const word = s.rounds[0].word.ar;
    s = act(s, a, false, "clue", { text: "secretclue" }, { now })!;
    expect(JSON.stringify(hostView(s))).not.toContain("secretclue");
    expect(JSON.stringify(hostView(s))).not.toContain(word);
    expect(JSON.stringify(playerView(s, s.rounds[0].guesserId))).not.toContain(word);
    expect(JSON.stringify(playerView(s, a))).toContain(word);
  });
});
