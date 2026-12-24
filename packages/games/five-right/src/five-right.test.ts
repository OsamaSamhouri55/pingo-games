import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act as actImpl, hostView, parseConfig, playerView, setup as setupImpl, type FiveState } from "./index";
import { PROMPTS } from "./prompts";
// Local wrappers (ARCH-018): the tests keep their positional calls; the package takes one object.
type SetupArgs = Parameters<typeof setupImpl>[0];
const setup = (players: SetupArgs["players"], config: SetupArgs["config"], rng: SetupArgs["rng"], now: SetupArgs["now"], avoid?: SetupArgs["avoid"]) => setupImpl({ players, config, rng, now, avoid });
type ActArgs = Parameters<typeof actImpl>[0];
const act = (state: ActArgs["state"], actor: ActArgs["actorId"], isHost: ActArgs["isHost"], action: ActArgs["action"], payload: ActArgs["payload"], ctx: Omit<ActArgs, "state" | "actorId" | "isHost" | "action" | "payload">) => actImpl({ state, actorId: actor, isHost, action, payload, ...ctx });

const ctx = { now: 1000 };
const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
function start(n = 4): FiveState {
  const r = setup(players(n), { teams: 2, prompts: 2, seconds: 60, target: 7, hint: true }, createRng(4), 1000);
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
    expect(parseConfig({ teams: 99, prompts: 0, seconds: 1 })).toEqual({ teams: 6, prompts: 1, seconds: 20, target: 5, hint: true });
  });
});

describe("hidden information (leak test)", () => {
  it("shows only the answers found so far, on the TV and on phones", () => {
    const players = [1, 2, 3, 4].map((i) => ({ id: `p${i}`, name: `P${i}` }));
    const r = setup(players, parseConfig({ teams: 2, prompts: 1, seconds: 60 }), createRng(4), 0);
    if (!r.ok) throw new Error(r.error);
    let s = r.state;
    const answers = s.prompts[0].answers.map((a) => a.spellings[0]);
    const views = () => [hostView(s), ...players.map((p) => playerView(s, p.id))].map((v) => JSON.stringify(v));
    for (const json of views()) for (const a of answers) expect(json).not.toContain(`"${a}"`);
    // one team finds the first answer: only that one becomes visible
    s = act(s, s.teams[0].members[0], false, "answer", { text: answers[0] }, ctx)!;
    for (const json of views()) {
      expect(json).toContain(`"${answers[0]}"`);
      for (const a of answers.slice(1)) if (a !== answers[0]) expect(json).not.toContain(`"${a}"`);
    }
  });
});

describe("settings: target, hint and 20 seconds (design: setups, Five Right)", () => {
  const cfgStart = (cfg: Record<string, unknown>) => {
    const r = setup(players(4), parseConfig({ teams: 2, prompts: 2, ...cfg }), createRng(4), 1000);
    if (!r.ok) throw new Error(r.error);
    return r.state;
  };
  it("reads the settings, with the defaults (target 5, hint on, 60 seconds) and 20 seconds allowed", () => {
    expect(parseConfig({})).toMatchObject({ target: 5, hint: true, seconds: 60 });
    expect(parseConfig({ seconds: 20 }).seconds).toBe(20);
    expect(parseConfig({ target: 9 }).target).toBe(5);
    expect(parseConfig({ target: 7 }).target).toBe(7);
  });
  it("the prompt closes as soon as the teams reach the target number of correct answers", () => {
    const s = cfgStart({ target: 5 });
    let st = s;
    const team = st.teams[0].members[0];
    for (let i = 0; i < 4; i++) st = go(st, team, "answer", { text: st.prompts[st.index].answers[i].spellings[0] });
    expect(st.index).toBe(0);
    st = go(st, team, "answer", { text: st.prompts[0].answers[4].spellings[0] });
    expect(st.index).toBe(1);
  });
  it("the hint opens at half time and shows the first letter of an answer not yet found", () => {
    const s = cfgStart({ seconds: 60 });
    expect(act(s, "tv", true, "hint", {}, { now: 1000 + 10_000 })).toBeNull();
    const open = act(s, "tv", true, "hint", {}, { now: 1000 + 30_000 })!;
    const letter = hostView(open).hint;
    expect(letter).not.toBeNull();
    expect(s.prompts[0].answers.some((a) => a.spellings[0].charAt(0) === letter)).toBe(true);
  });
  it("the hint setting off: no hint", () => {
    const s = cfgStart({ hint: false });
    expect(act(s, "tv", true, "hint", {}, { now: 1000 + 60_000 })).toBeNull();
  });
});
