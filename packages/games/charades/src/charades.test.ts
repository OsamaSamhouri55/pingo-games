import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act, hostView, parseConfig, playerView, setup, type CharadesState } from "./index";
import { WORDS } from "./words";

const ctx = { now: 1000 };
const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
const cfg = { seconds: 60, rounds: 2 };
function start(n = 4, seed = 1): CharadesState {
  const r = setup(players(n), cfg, createRng(seed));
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
const go = (s: CharadesState, actor: string, isHost: boolean, action: string) => {
  const n = act(s, actor, isHost, action, undefined, ctx);
  if (!n) throw new Error(`${action} refused`);
  return n;
};

describe("setup", () => {
  it("makes two teams and needs at least two players", () => {
    const s = start();
    expect(s.teams).toHaveLength(2);
    expect(setup(players(1), cfg, createRng(1))).toEqual({ ok: false, error: "too_few_players" });
  });
  it("reads settings safely", () => {
    expect(parseConfig({ seconds: 5, rounds: 99 })).toMatchObject({ seconds: 30, rounds: 10 });
  });
});

describe("word secrecy", () => {
  it("only the acting player sees the word; the TV and everyone else never do", () => {
    let s = go(start(), "tv", true, "start");
    const actor = s.current!.actor;
    expect((playerView(s, actor) as { word: unknown }).word).not.toBeNull();
    const others = s.players.filter((p) => p.id !== actor);
    for (const p of others) expect(JSON.stringify(playerView(s, p.id))).not.toContain(s.current!.word.en);
    expect(JSON.stringify(hostView(s))).not.toContain(s.current!.word.en);
    expect(JSON.stringify(hostView(s))).not.toContain(s.current!.word.ar);
  });
});

describe("turns", () => {
  it("a correct guess scores for the acting team, then the turn passes to the other team", () => {
    let s = go(start(), "tv", true, "start");
    const first = s.current!.team;
    s = go(s, "tv", true, "correct");
    expect(s.teams[first].score).toBe(1);
    expect(s.turn).toBe(1 - first);
    expect(s.current).toBeNull();
  });
  it("passing scores nothing and still passes the turn", () => {
    let s = go(start(), "tv", true, "start");
    const first = s.current!.team;
    s = go(s, "tv", true, "pass");
    expect(s.teams.map((t) => t.score)).toEqual([0, 0]);
    expect(s.turn).toBe(1 - first);
  });
  it("each team's members take turns acting", () => {
    let s = start(4, 3);
    const teamOneActors: string[] = [];
    for (let i = 0; i < 4; i++) {
      s = go(s, "tv", true, "start");
      if (s.current!.team === 0) teamOneActors.push(s.current!.actor);
      s = go(s, "tv", true, "pass");
    }
    expect(new Set(teamOneActors).size).toBe(teamOneActors.length);
  });
  it("only the host can start, score or pass; the game ends after all turns", () => {
    let s = start();
    expect(act(s, "p0", false, "start", undefined, ctx)).toBeNull();
    s = go(s, "tv", true, "start");
    expect(act(s, "p0", false, "correct", undefined, ctx)).toBeNull();
    for (let i = 0; i < 3; i++) { s = go(s, "tv", true, "pass"); if (!s.done) s = go(s, "tv", true, "start"); }
    s = go(s, "tv", true, "pass");
    expect(s.done).toBe(true);
  });
  it("never repeats a word in one game", () => {
    expect(new Set(WORDS.map((w) => w.ar)).size).toBe(WORDS.length);
  });
});

describe("typed guesses (guess mode: typed)", () => {
  const four = [1, 2, 3, 4].map((i) => ({ id: `p${i}`, name: `P${i}` }));
  const begin = (guessMode: "aloud" | "typed") => {
    const r = setup(four, parseConfig({ guessMode }), createRng(3));
    if (!r.ok) throw new Error(r.error);
    return act(r.state, "tv", true, "start", {}, { now: 0 })!;
  };
  it("a right typed guess from the acting team scores and ends the turn", () => {
    const s = begin("typed");
    const cur = s.current!;
    const mate = s.teams[cur.team].members.find((m) => m !== cur.actor)!;
    const after = act(s, mate, false, "guess", { text: cur.word.en }, { now: 1000 })!;
    expect(after.teams[cur.team].score).toBe(1);
    expect(after.current).toBeNull();
    expect(hostView(after).lastGot?.word.en).toBe(cur.word.en);
  });
  it("a wrong guess is logged and the turn goes on; the actor and the other team cannot type", () => {
    const s = begin("typed");
    const cur = s.current!;
    const mate = s.teams[cur.team].members.find((m) => m !== cur.actor)!;
    const rival = s.teams[1 - cur.team].members[0];
    const after = act(s, mate, false, "guess", { text: "zzzz" }, { now: 1000 })!;
    expect(after.current).not.toBeNull();
    expect(hostView(after).guesses).toEqual([{ name: four.find((p) => p.id === mate)!.name, text: "zzzz", correct: false }]);
    expect(act(s, cur.actor, false, "guess", { text: "x" }, { now: 1000 })).toBeNull();
    expect(act(s, rival, false, "guess", { text: "x" }, { now: 1000 })).toBeNull();
  });
  it("out-loud mode does not take typed guesses", () => {
    const s = begin("aloud");
    const mate = s.teams[s.current!.team].members.find((m) => m !== s.current!.actor)!;
    expect(act(s, mate, false, "guess", { text: "x" }, { now: 1000 })).toBeNull();
  });
});
