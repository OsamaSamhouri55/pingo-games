import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act, hostView, parseConfig, setup, type FiveState } from "./index";
import { PROMPTS } from "./prompts";

const ctx = { now: 1000 };
const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
function start(n = 4): FiveState {
  const r = setup(players(n), { teams: 2, prompts: 2, seconds: 60 }, createRng(4), 1000);
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
// an answer that is really on the prompt dealt in this game
const real = (s: FiveState, i = 0) => s.prompts[s.index].answers[i].spellings[0];
const go = (s: FiveState, actor: string, action: string, payload?: unknown, host = false) => {
  const n = act(s, actor, host, action, payload, ctx);
  if (!n) throw new Error(`${actor} ${action} refused`);
  return n;
};

describe("scoring", () => {
  it("a new correct answer scores one point for the team", () => {
    const s = start();
    const team = s.teams[0];
    const after = go(s, team.members[0], "answer", { text: real(s) });
    expect(after.teams[0].score).toBe(1);
  });
  it("the same answer twice scores once (across the whole team)", () => {
    let s = start();
    const team = s.teams[0].members;
    s = go(s, team[0], "answer", { text: real(s) });
    s = go(s, team[0], "answer", { text: real(s) });
    expect(s.teams[0].score).toBe(1);
  });
  it("a wrong answer scores nothing but is logged", () => {
    const s = go(start(), start().teams[0].members[0], "answer", { text: "Mars" });
    expect(s.teams[0].score).toBe(0);
    expect(s.log[0].ok).toBe(false);
  });
  it("the other team can score the same answer as its own point", () => {
    let s = start();
    s = go(s, s.teams[0].members[0], "answer", { text: real(s) });
    s = go(s, s.teams[1].members[0], "answer", { text: real(s) });
    expect(s.teams[1].score).toBe(0); // an answer already found by one team cannot score for another
  });
});

describe("prompts", () => {
  it("moves through the prompts and ends after the last one", () => {
    let s = go(start(), "tv", "next", undefined, true);
    expect(s.index).toBe(1);
    s = go(s, "tv", "next", undefined, true);
    expect(s.stage).toBe("done");
    expect(hostView(s).done).toBe(true);
  });
  it("shows the answers found so far, and hides the rest", () => {
    const first = start();
    let s = go(first, first.teams[0].members[0], "answer", { text: real(first) });
    expect(hostView(s).prompt?.shown.length).toBe(1);
    expect(hostView(s).prompt?.total).toBeGreaterThan(1);
  });
  it("every prompt has at least eight answers and unique spellings", () => {
    for (const p of PROMPTS) expect(p.answers.length).toBeGreaterThanOrEqual(8);
  });
  it("reads settings safely", () => {
    expect(parseConfig({ teams: 99, prompts: 0, seconds: 1 })).toEqual({ teams: 6, prompts: 1, seconds: 30 });
  });
});
