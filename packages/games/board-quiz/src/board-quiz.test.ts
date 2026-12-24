import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { PLAYABLE_CATEGORIES, act as actImpl, hostView, parseConfig, playerView, setup as setupImpl, type BQState } from "./index";
// Local wrappers (ARCH-018): the tests keep their positional calls; the package takes one object.
type SetupArgs = Parameters<typeof setupImpl>[0];
const setup = (players: SetupArgs["players"], config: SetupArgs["config"], rng: SetupArgs["rng"], avoid?: SetupArgs["avoid"]) => setupImpl({ players, config, rng, avoid });
type ActArgs = Parameters<typeof actImpl>[0];
const act = (state: ActArgs["state"], actor: ActArgs["actorId"], isHost: ActArgs["isHost"], action: ActArgs["action"], payload: ActArgs["payload"], ctx: Omit<ActArgs, "state" | "actorId" | "isHost" | "action" | "payload">) => actImpl({ state, actorId: actor, isHost, action, payload, ...ctx });

const ctx = { now: 0 };
const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
const cats = PLAYABLE_CATEGORIES.slice(0, 6);
function start(n = 4, names = ["الأحمر", "الأزرق"], seed = 2): BQState {
  const r = setup(players(n), { categories: cats, names, answerSeconds: 30 }, createRng(seed));
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
const go = (s: BQState, actor: string, isHost: boolean, action: string, payload?: unknown) => {
  const n = act(s, actor, isHost, action, payload, ctx);
  if (!n) throw new Error(`${actor} ${action} refused`);
  return n;
};
const refused = (s: BQState, actor: string, action: string, payload?: unknown, isHost = false) =>
  expect(act(s, actor, isHost, action, payload, ctx)).toBeNull();

describe("setup", () => {
  it("has exactly two teams with the names chosen, and every player on one team", () => {
    const s = start();
    expect(s.teams.map((t) => t.name)).toEqual(["الأحمر", "الأزرق"]);
    expect(s.teams.flatMap((t) => t.members).sort()).toEqual(["p0", "p1", "p2", "p3"]);
  });
  it("builds a 6 × 6 board: two cells each of 200, 400 and 600 per category", () => {
    const s = start();
    expect(s.cells).toHaveLength(6);
    expect(s.cells.every((col) => col.map((c) => c.value).join() === "200,200,400,400,600,600")).toBe(true);
  });
  it("uses one different question per cell", () => {
    expect(new Set(start().cells.flat().map((c) => c.qid)).size).toBe(36);
  });
  it("needs exactly six categories, all playable, and two or more players", () => {
    expect(setup(players(4), { categories: cats.slice(0, 5), names: [], answerSeconds: 30 }, createRng(1))).toEqual({ ok: false, error: "bad_categories" });
    expect(setup(players(1), { categories: cats, names: [], answerSeconds: 30 }, createRng(1))).toEqual({ ok: false, error: "too_few_players" });
  });
  it("gives default team names when none are typed, and reads settings safely", () => {
    // Default teams carry a token; the screen shows it in the viewer's language (QA-011).
    expect(start(4, [])).toMatchObject({ teams: [{ name: "team:1" }, { name: "team:2" }] });
    expect(parseConfig({ categories: [1, "a"], names: ["  x  ", 5] })).toEqual({ categories: ["a"], names: ["x"], answerSeconds: 30 });
  });
});

describe("picking and answering", () => {
  it("the team on turn picks a number; only its members (or the host) may pick", () => {
    const s = start();
    refused(s, s.teams[1].members[0], "pick", { category: 0, row: 0 });
    const picked = go(s, s.teams[0].members[0], false, "pick", { category: 0, row: 0 });
    expect(picked.current?.value).toBe(200);
    expect(picked.current?.stage).toBe("answer");
  });
  it("nobody can buzz: there is no buzz action", () => {
    const s = go(start(), start().teams[0].members[0], false, "pick", { category: 0, row: 0 });
    refused(s, s.teams[1].members[0], "buzz");
  });
  it("the host picks the team that answered correctly, and that team gets the value", () => {
    let s = go(start(), start().teams[0].members[0], false, "pick", { category: 1, row: 2 });
    s = go(s, "tv", true, "award", { teamId: s.teams[1].id });
    expect(s.teams[1].score).toBe(400);
    expect(s.teams[0].score).toBe(0);
    expect(s.current?.stage).toBe("revealed");
  });
  it("if nobody answered correctly, no team gets the points", () => {
    let s = go(start(), start().teams[0].members[0], false, "pick", { category: 0, row: 0 });
    s = go(s, "tv", true, "award", { teamId: null });
    expect(s.teams.map((t) => t.score)).toEqual([0, 0]);
    expect(s.current?.winner).toBeNull();
  });
  it("the answer is hidden until the host shows it", () => {
    let s = go(start(), start().teams[0].members[0], false, "pick", { category: 0, row: 0 });
    expect(hostView(s).current?.answer).toBeNull();
    expect(playerView(s, s.teams[1].members[0]).kind === "player" && (playerView(s, s.teams[1].members[0]) as { current: { answer: unknown } }).current.answer).toBeNull();
    s = go(s, "tv", true, "show");
    expect(hostView(s).current?.answer).not.toBeNull();
  });
  it("the turn alternates after every cell, whatever the answer", () => {
    let s = go(start(), start().teams[0].members[0], false, "pick", { category: 0, row: 0 });
    s = go(s, "tv", true, "award", { teamId: null });
    s = go(s, "tv", true, "next");
    expect(s.turn).toBe(1);
    s = go(s, s.teams[1].members[0], false, "pick", { category: 0, row: 1 });
    s = go(s, "tv", true, "award", { teamId: s.teams[1].id });
    s = go(s, "tv", true, "next");
    expect(s.turn).toBe(0);
  });
  it("the game ends after all 36 cells, with the higher score winning", () => {
    let s = start();
    for (let i = 0; i < 36; i++) {
      const cell = s.cells.flatMap((col, ci) => col.map((c, ri) => ({ c, ci, ri }))).find((x) => !x.c.used)!;
      s = go(s, s.teams[s.turn].members[0], false, "pick", { category: cell.ci, row: cell.ri });
      s = go(s, "tv", true, "award", { teamId: s.teams[0].id });
      s = go(s, "tv", true, "next");
    }
    expect(s.done).toBe(true);
    expect(hostView(s).winners).toEqual([s.teams[0].id]);
  });
  it("only the host can award, show or move on", () => {
    const s = go(start(), start().teams[0].members[0], false, "pick", { category: 0, row: 0 });
    refused(s, s.teams[0].members[0], "award", { teamId: s.teams[0].id });
    refused(s, s.teams[0].members[0], "next");
  });
});

describe("score correction", () => {
  it("the host adds or takes 100 from a team; players cannot", () => {
    const s = start();
    const id = s.teams[0].id;
    expect(go(s, "tv", true, "adjust", { teamId: id, delta: 100 }).teams[0].score).toBe(100);
    expect(go(s, "tv", true, "adjust", { teamId: id, delta: -100 }).teams[0].score).toBe(-100);
    refused(s, "p0", "adjust", { teamId: id, delta: 100 });
    refused(s, "tv", "adjust", { teamId: id, delta: 500 }, true);
  });
});

describe("lifelines", () => {
  // the team on turn picks a cell, so a question is on the board
  const onQuestion = (s: BQState) => go(s, s.teams[s.turn].members[0], false, "pick", { category: 0, row: 0 });
  it("Run skips the question: nobody scores, the cell is used and the turn passes", () => {
    const s = onQuestion(start());
    const t = s.turn;
    const r = go(s, s.teams[t].members[0], false, "lifeline", { kind: "run" });
    expect(r.current).toBeNull();
    expect(r.cells[0][0].used).toBe(true);
    expect(r.turn).not.toBe(t);
    expect(r.teams.every((x) => x.score === 0)).toBe(true);
  });
  it("Call hands the question to the other team", () => {
    const s = onQuestion(start());
    const t = s.turn;
    const called = go(s, s.teams[t].members[0], false, "lifeline", { kind: "call" });
    expect(hostView(called).current!.answering!.teamId).toBe(s.teams[t === 0 ? 1 : 0].id);
  });
  it("×2 is used before the cell is picked: the next question is worth double", () => {
    const s = start();
    const armed = go(s, s.teams[s.turn].members[0], false, "lifeline", { kind: "double" });
    expect(hostView(armed).armedDouble).toBe(true);
    const picked = go(armed, "tv", true, "pick", { category: 0, row: 0 });
    const base = s.cells[0][0].value;
    expect(picked.current!.value).toBe(base * 2);
    expect(hostView(picked).armedDouble).toBe(false);
    const scored = go(picked, "tv", true, "award", { teamId: picked.teams[picked.turn].id });
    expect(scored.teams[picked.turn].score).toBe(base * 2);
  });
  it("×2 cannot be used once a cell is chosen, and only once per team", () => {
    const picked = onQuestion(start());
    refused(picked, picked.teams[picked.turn].members[0], "lifeline", { kind: "double" });
    const armed = go(start(), start().teams[0].members[0], false, "lifeline", { kind: "double" });
    refused(armed, armed.teams[0].members[0], "lifeline", { kind: "double" });
  });
  it("each lifeline is used once per team; the other team cannot use the lifelines of the team on turn", () => {
    const s = onQuestion(start());
    const t = s.turn;
    const r = go(s, s.teams[t].members[0], false, "lifeline", { kind: "call" });
    refused(r, r.teams[t].members[0], "lifeline", { kind: "call" });
    refused(s, s.teams[t === 0 ? 1 : 0].members[0], "lifeline", { kind: "run" });
    refused(s, "tv", "lifeline", { kind: "bogus" }, true);
  });
  it("Run and Call only on a question still being answered", () => {
    refused(start(), "p0", "lifeline", { kind: "run" });
    refused(start(), "p0", "lifeline", { kind: "call" });
  });
});

describe("answer timer", () => {
  const pickAt = (s: BQState, now: number) => act(s, s.teams[s.turn].members[0], false, "pick", { category: 0, row: 0 }, { now });
  it("the setup takes 15, 30 or 45 seconds, default 30", () => {
    expect(parseConfig({ answerSeconds: 45 }).answerSeconds).toBe(45);
    expect(parseConfig({ answerSeconds: 20 }).answerSeconds).toBe(30);
    expect(parseConfig({}).answerSeconds).toBe(30);
  });
  it("a picked question gets the time to answer", () => {
    const r = pickAt(start(), 1000)!;
    expect(hostView(r).current!.endsAt).toBe(1000 + 30_000);
  });
  it("the timeout reveals the question with nobody scoring, only once the time has run out", () => {
    const s = pickAt(start(), 1000)!;
    expect(act(s, "tv", true, "timeout", {}, { now: 1000 + 10_000 })).toBeNull();
    const r = act(s, "tv", true, "timeout", {}, { now: 1000 + 30_000 })!;
    expect(r.current!.stage).toBe("revealed");
    expect(r.current!.winner).toBeNull();
    expect(r.teams.every((x) => x.score === 0)).toBe(true);
  });
  it("only the host reports the timeout", () => {
    const s = pickAt(start(), 1000)!;
    refused(s, s.teams[s.turn].members[0], "timeout", {});
  });
});

describe("hidden information (leak test)", () => {
  it("keeps the answer off the TV and phones until the host shows it", () => {
    let s = start();
    const turn = s.turn;
    const picker = s.teams[turn].members[0];
    s = go(s, picker, false, "pick", { category: 0, row: 0 });
    const views = () => [hostView(s), ...s.players.map((p) => playerView(s, p.id))];
    for (const v of views()) expect((v as { current?: { answer: unknown } }).current?.answer ?? null).toBeNull();
    s = go(s, "host", true, "show");
    for (const v of views()) expect((v as { current?: { answer: unknown } }).current?.answer).not.toBeNull();
  });
});
