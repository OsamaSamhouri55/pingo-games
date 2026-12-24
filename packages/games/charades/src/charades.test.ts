import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act as actImpl, hostView, parseConfig, playerView, setup as setupImpl, type CharadesState } from "./index";
import { levelOf, WORDS } from "@pingo/content/charades/words";
// Local wrappers (ARCH-018): the tests keep their positional calls; the package takes one object.
type SetupArgs = Parameters<typeof setupImpl>[0];
const setup = (players: SetupArgs["players"], config: SetupArgs["config"], rng: SetupArgs["rng"], avoid?: SetupArgs["avoid"]) => setupImpl({ players, config, rng, avoid });
type ActArgs = Parameters<typeof actImpl>[0];
const act = (state: ActArgs["state"], actor: ActArgs["actorId"], isHost: ActArgs["isHost"], action: ActArgs["action"], payload: ActArgs["payload"], ctx: Omit<ActArgs, "state" | "actorId" | "isHost" | "action" | "payload">) => actImpl({ state, actorId: actor, isHost, action, payload, ...ctx });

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

describe("word level and hint (design: setups, Charades)", () => {
  it("reads the level and hint settings, with the design defaults", () => {
    expect(parseConfig({})).toMatchObject({ level: "mixed", hint: true });
    expect(parseConfig({ level: "hard", hint: false })).toMatchObject({ level: "hard", hint: false });
    expect(parseConfig({ level: "silly" }).level).toBe("mixed");
  });
  it("easy and hard decks only use words of that level", () => {
    const easy = setup(players(4), { ...cfg, level: "easy" }, createRng(3));
    const hard = setup(players(4), { ...cfg, level: "hard" }, createRng(3));
    if (!easy.ok || !hard.ok) throw new Error("setup");
    expect(easy.state.deck.every((w) => levelOf(w) === "easy")).toBe(true);
    expect(hard.state.deck.every((w) => levelOf(w) === "hard")).toBe(true);
    expect(WORDS.some((w) => levelOf(w) === "easy") && WORDS.some((w) => levelOf(w) === "hard")).toBe(true);
  });
  it("the hint opens only after half the time, only for the host, and only once", () => {
    const s = act(start(), "tv", true, "start", {}, { now: 1000 })!;
    const half = 1000 + 30_000;
    expect(act(s, "tv", true, "hint", {}, { now: 1000 + 10_000 })).toBeNull();
    const open = act(s, "tv", true, "hint", {}, { now: half })!;
    expect(open.current!.hintOpen).toBe(true);
    expect(act(open, "tv", true, "hint", {}, { now: half + 1000 })).toBeNull();
    refused(s, s.current!.actor, "hint", {});
  });
  it("hint setting off: no hint at all", () => {
    const r = setup(players(4), { ...cfg, hint: false }, createRng(1));
    if (!r.ok) throw new Error(r.error);
    const s = act(r.state, "tv", true, "start", {}, { now: 1000 })!;
    refused(s, "tv", "hint", {}, true);
  });
  it("the hint never reaches the acting player; the guessing team sees it once open; the other team does not", () => {
    const s = act(start(), "tv", true, "start", {}, { now: 1000 })!;
    const open = act(s, "tv", true, "hint", {}, { now: 1000 + 30_000 })!;
    const actor = open.current!.actor;
    const guessers = open.teams[open.current!.team].members.filter((m) => m !== actor);
    const other = open.teams[open.current!.team === 0 ? 1 : 0].members[0];
    expect((playerView(open, actor) as { hint: string | null }).hint).toBeNull();
    expect((playerView(open, guessers[0]) as { hint: string | null }).hint).toBe(open.current!.word.ar.charAt(0));
    expect((playerView(open, other) as { hint: string | null }).hint).toBeNull();
    expect(JSON.stringify(playerView(open, other))).not.toContain(open.current!.word.ar.charAt(0) + '"');
  });
});

function refused(s: CharadesState, id: string, action: string, payload?: unknown, isHost = false) {
  expect(act(s, id, isHost, action, payload, ctx)).toBeNull();
}
