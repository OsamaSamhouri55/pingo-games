import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act as actImpl, DEFAULT_CONFIG, hostView, parseConfig, playerView, QUESTIONS, setup as setupImpl, SJ_CATEGORIES, type SJConfig, type SJPlayerView, type SJState } from "./index";
import { QUESTION_BY_ID } from "@pingo/content/seen-jeem/questions";
import { clues, order, t } from "@pingo/content/seen-jeem/kit";
// Local wrappers (ARCH-018): the tests keep their positional calls; the package takes one object.
type SetupArgs = Parameters<typeof setupImpl>[0];
const setup = (players: SetupArgs["players"], config: SetupArgs["config"], rng: SetupArgs["rng"], now: SetupArgs["now"], avoid?: SetupArgs["avoid"]) => setupImpl({ players, config, rng, now, avoid });
type ActArgs = Parameters<typeof actImpl>[0];
const act = (state: ActArgs["state"], actor: ActArgs["actorId"], isHost: ActArgs["isHost"], action: ActArgs["action"], payload: ActArgs["payload"], ctx: Omit<ActArgs, "state" | "actorId" | "isHost" | "action" | "payload">) => actImpl({ state, actorId: actor, isHost, action, payload, ...ctx });

const ctx = { now: 1_000, rng: createRng(1) };
const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
function start(n = 4, cfg: Partial<SJConfig> = {}, seed = 3): SJState {
  const r = setup(players(n), { ...DEFAULT_CONFIG, ...cfg }, createRng(seed), 0);
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
const host = (s: SJState, action: string, payload?: unknown) => {
  const n = act(s, "tv", true, action, payload, ctx);
  if (!n) throw new Error(`host ${action} refused`);
  return n;
};
const play = (s: SJState, id: string, action: string, payload?: unknown) => {
  const n = act(s, id, false, action, payload, ctx);
  if (!n) throw new Error(`${id} ${action} refused`);
  return n;
};
const refused = (s: SJState, id: string, action: string, payload?: unknown, isHost = false) => expect(act(s, id, isHost, action, payload, ctx)).toBeNull();
const teamOf = (s: SJState, team: number) => s.teams[team].members[0];

describe("score correction", () => {
  it("the host adds or takes 100 from a team; players cannot", () => {
    const s = start();
    const id = s.teams[0].id;
    expect(host(s, "adjust", { teamId: id, delta: 100 }).teams[0].score).toBe(s.teams[0].score + 100);
    refused(s, teamOf(s, 0), "adjust", { teamId: id, delta: 100 });
    refused(s, "tv", "adjust", { teamId: id, delta: 7 }, true);
  });
});

describe("question bank", () => {
  it("has unique ids and enough categories with all five difficulty levels to build a board", () => {
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
    const playable = SJ_CATEGORIES.filter((c) => [1, 2, 3, 4, 5].every((d) => QUESTIONS.some((q) => q.category === c.id && q.difficulty === d)));
    expect(playable.length).toBeGreaterThanOrEqual(6);
  });
  it("lists every category from the owner's list, in Arabic and English", () => {
    expect(SJ_CATEGORIES.length).toBeGreaterThanOrEqual(74);
    expect(SJ_CATEGORIES.every((c) => c.ar && c.en)).toBe(true);
  });
});

describe("setup and settings", () => {
  it("splits players into teams, builds a 6×5 board and starts the quick-fire round", () => {
    const s = start(5);
    expect(s.teams).toHaveLength(2);
    expect(s.teams.flatMap((t) => t.members).sort()).toEqual(["p0", "p1", "p2", "p3", "p4"]);
    expect(s.board?.cells).toHaveLength(6);
    expect(s.quickQs).toHaveLength(10);
    expect(s.round).toBe("quick");
    expect(s.current?.stage).toBe("buzz");
  });
  it("solo mode gives everyone their own team; the judge does not play", () => {
    const s = start(4, { teams: 0, judgeId: "p3" });
    expect(s.teams.map((t) => t.members.length)).toEqual([1, 1, 1]);
    expect(s.teams.flatMap((t) => t.members)).not.toContain("p3");
  });
  it("refuses fewer than two players or no rounds, and reads settings safely", () => {
    expect(setup(players(1), DEFAULT_CONFIG, createRng(1), 0)).toEqual({ ok: false, error: "too_few_players" });
    expect(setup(players(4), { ...DEFAULT_CONFIG, quick: false, board: false, final: false }, createRng(1), 0)).toEqual({ ok: false, error: "no_rounds" });
    expect(parseConfig({ teams: 99, quickCount: 1, doubles: 5, quick: "yes" })).toMatchObject({ teams: 10, quickCount: 3, doubles: 2, quick: true });
  });
});

describe("no answer options", () => {
  it("the TV and phones never receive answer options or the answer before the host reveals it", () => {
    let s = start(5);
    s = play(s, teamOf(s, 0), "buzz");
    const tv = JSON.stringify(hostView(s));
    expect(tv).not.toContain('"options"');
    expect(hostView(s).current?.answer).toBeNull();
    for (const id of ["p0", "p1", "p2", "p3", "p4"]) expect(JSON.stringify(playerView(s, id))).not.toContain('"options"');
    expect(JSON.stringify(playerView(s, teamOf(s, 0)))).not.toContain(QUESTIONS.find((q) => q.type === "mcq")!.a.en);
  });
  it("phones cannot pick an answer: there is no answer action at all", () => {
    let s = play(start(), "p0", "buzz");
    refused(s, "p0", "answer", { option: 0 });
    refused(s, "p0", "sequence", { sequence: [0] });
    expect(playerView(s, "p0")).toMatchObject({ canBuzz: false });
  });
});

describe("quick-fire", () => {
  it("the first buzz wins and locks the others out while someone answers", () => {
    let s = play(start(), "p0", "buzz");
    expect(s.current?.answering).toEqual({ teamId: "t1", playerId: "p0" });
    refused(s, "p1", "buzz");
    expect((playerView(s, "p1") as SJPlayerView).canBuzz).toBe(false);
  });
  it("a spoken right answer, marked by the host, scores 100 and the question is revealed", () => {
    let s = play(start(), "p0", "buzz");
    s = host(s, "judge", { correct: true });
    expect(s.teams[0].score).toBe(100);
    expect(s.current?.stage).toBe("revealed");
  });
  it("a wrong answer locks that team and opens the buzzers to the others", () => {
    let s = play(start(), "p0", "buzz");
    s = host(s, "judge", { correct: false });
    expect(s.current?.stage).toBe("buzz");
    expect((playerView(s, teamOf(s, 0)) as SJPlayerView).canBuzz).toBe(false);
    expect((playerView(s, teamOf(s, 1)) as SJPlayerView).canBuzz).toBe(true);
    s = play(s, teamOf(s, 1), "buzz");
    s = host(s, "judge", { correct: false });
    expect(s.current?.stage).toBe("revealed");
    expect(s.teams[0].score + s.teams[1].score).toBe(0);
  });
  it("only the host or the chosen judge can mark an answer", () => {
    let s = start(4, { judgeId: "p3" });
    s = play(s, teamOf(s, 0), "buzz");
    refused(s, "p1", "judge", { correct: true });
    s = act(s, "p3", false, "judge", { correct: true }, ctx)!;
    expect(s.teams[0].score).toBe(100);
  });
  it("the judge sees the answer; the others do not", () => {
    let s = start(4, { judgeId: "p3" });
    s = play(s, teamOf(s, 0), "buzz");
    expect((playerView(s, "p3") as SJPlayerView).judgeAnswer).not.toBeNull();
    expect((playerView(s, "p1") as SJPlayerView).judgeAnswer).toBeNull();
  });
  it("the host moves on to the next question once the answer is revealed", () => {
    let s = host(play(start(), "p0", "buzz"), "judge", { correct: true });
    refused(s, "p0", "next");
    s = host(s, "next");
    expect(s.quickIndex).toBe(1);
  });
});

describe("board", () => {
  it("the team whose turn it is answers first; a wrong answer lets another team steal", () => {
    let s = host(start(4, { doubles: 0 }), "skipRound");
    expect(s.round).toBe("board");
    s = host(s, "pick", { category: 0, row: 2 });
    expect(s.current?.answering).toEqual({ teamId: "t1", playerId: null });
    s = host(s, "judge", { correct: false });
    expect(s.current?.stage).toBe("buzz");
    s = play(s, teamOf(s, 1), "buzz");
    s = host(s, "judge", { correct: true });
    expect(s.teams[1].score).toBe(300);
    s = host(s, "next");
    expect(s.board?.cells[0][2].used).toBe(true);
    expect(s.board?.turn).toBe(1);
  });
  it("phones cannot pick cells", () => {
    refused(host(start(4, { doubles: 0 }), "skipRound"), "p0", "pick", { category: 0, row: 0 });
  });
  it("double cells stay hidden on the board until picked", () => {
    let s = host(start(4, { doubles: 2 }), "skipRound");
    expect(hostView(s).board?.cells.flat().some((c) => c.double)).toBe(false);
  });
});

describe("clues and ordering", () => {
  const clueQ = clues("test-clues", 1, t("اختر الدولة", "Which country"), t("اليابان", "Japan"), [t("عاصمتها طوكيو", "Its capital is Tokyo"), t("أرض الشمس المشرقة", "Land of the rising sun")]);
  const orderQ = order("test-order", 1, t("رتّب", "Put in order"), [t("عطارد", "Mercury"), t("الزهرة", "Venus"), t("الأرض", "Earth")]);
  (QUESTION_BY_ID as Map<string, typeof clueQ>).set(clueQ.id, clueQ);
  (QUESTION_BY_ID as Map<string, typeof orderQ>).set(orderQ.id, orderQ);
  it("clue questions reveal one clue at a time", () => {
    const clueId = clueQ.id;
    let s = start(4);
    s = { ...s, current: { ...s.current!, qid: clueId, cluesShown: 0 } };
    expect(hostView(s).current?.question.clues).toEqual([]);
    s = host(s, "clue");
    expect(hostView(s).current?.question.clues).toHaveLength(1);
    expect(JSON.stringify(playerView(s, "p0"))).toContain("Its capital is Tokyo");
  });
  it("ordering questions show the items shuffled, and never the correct order", () => {
    const orderId = orderQ.id;
    let s = start(4);
    s = { ...s, orders: { ...s.orders, [orderId]: [2, 0, 1] }, current: { ...s.current!, qid: orderId } };
    const items = hostView(s).current?.question.items;
    expect(items?.map((i) => i.en)).toEqual(["Earth", "Mercury", "Venus"]);
    expect(hostView(s).current?.answer).toBeNull();
  });
});

describe("final", () => {
  function toFinal(): SJState {
    let s = start(4, { quick: false, board: false });
    expect(s.round).toBe("final");
    s.teams[0].score = 500;
    s.teams[1].score = 200;
    return s;
  }
  it("wagers are secret and capped at the team's points; the question appears after the wagers", () => {
    let s = toFinal();
    s = play(s, teamOf(s, 0), "wager", { amount: 9999 });
    s = play(s, teamOf(s, 1), "wager", { amount: 150 });
    expect(s.final?.wagers).toEqual({ t1: 500, t2: 150 });
    expect(hostView(s).final?.question).toBeNull();
    s = host(s, "next");
    expect(hostView(s).final?.question).not.toBeNull();
    expect(hostView(s).final?.answer).toBeNull();
  });
  it("teams answer out loud; the host marks each team, then the wagers are paid or lost", () => {
    let s = toFinal();
    s = play(s, teamOf(s, 0), "wager", { amount: 500 });
    s = play(s, teamOf(s, 1), "wager", { amount: 150 });
    s = host(s, "next");
    s = host(s, "next");
    expect(s.final?.stage).toBe("judge");
    refused(s, "p0", "next");
    s = host(s, "finalJudge", { teamId: "t1", correct: true });
    s = host(s, "finalJudge", { teamId: "t2", correct: false });
    s = host(s, "next");
    expect(s.round).toBe("done");
    expect([s.teams[0].score, s.teams[1].score]).toEqual([1000, 50]);
    expect(hostView(s).winners).toEqual(["t1"]);
  });
});

describe("no repeats for a player", () => {
  it("skips questions in the exclusion set when there are enough left", () => {
    const first = start(4, {}, 9);
    const used = first.quickQs;
    const r = setup(players(4), DEFAULT_CONFIG, createRng(9), 0, new Set(used));
    if (!r.ok) throw new Error(r.error);
    expect(r.state.quickQs.some((q) => used.includes(q))).toBe(false);
  });
  it("reports every question a game used", async () => {
    const { questionsUsed } = await import("./index");
    const s = start(4, {}, 2);
    expect(questionsUsed(s).length).toBeGreaterThan(0);
    expect(new Set(questionsUsed(s)).size).toBe(questionsUsed(s).length);
  });
});

describe("lifelines (board round)", () => {
  // host skips quick-fire to the board, then picks the first cell for the team on turn
  const onBoard = (cfg: Partial<SJConfig> = {}) => {
    let s = start(4, cfg);
    s = host(s, "skipRound");
    return host(s, "pick", { category: 0, row: 0 });
  };
  const toBoard = () => host(start(4), "skipRound");
  it("Run skips the cell: no points, the turn passes, the cell is used", () => {
    const s = onBoard();
    const t = s.board!.turn;
    const r = host(s, "lifeline", { kind: "run" });
    expect(r.current).toBeNull();
    expect(r.board!.cells[0][0].used).toBe(true);
    expect(r.board!.turn).not.toBe(t);
    expect(r.teams.every((x) => x.score === 0)).toBe(true);
  });
  it("Call locks the team on turn out and opens the buzzers to the others", () => {
    const s = onBoard();
    const turnTeam = s.teams[s.board!.turn].id;
    const r = host(s, "lifeline", { kind: "call" });
    expect(r.current!.locked).toContain(turnTeam);
    expect(r.current!.stage).toBe("buzz");
    expect(r.current!.answering).toBeNull();
  });
  it("×2 is used before the cell is picked: the next cell is worth double", () => {
    const s = toBoard();
    const armed = host(s, "lifeline", { kind: "double" });
    expect(hostView(armed).armedDouble).toBe(true);
    const base = s.board!.cells[0][0].value;
    const picked = host(armed, "pick", { category: 0, row: 0 });
    expect(picked.current!.value).toBe(base * 2);
    expect(hostView(picked).armedDouble).toBe(false);
  });
  it("BIZ-008: ×2 armed before a hidden double cell stacks to four times the base value", () => {
    const s = toBoard();
    const cells = s.board!.cells;
    let found: [number, number] | null = null;
    cells.forEach((col, ci) => col.forEach((c, ri) => { if (!found && c.double && !c.used) found = [ci, ri]; }));
    expect(found).not.toBeNull();
    const [ci, ri] = found!;
    const base = cells[ci][ri].value;
    const armed = host(s, "lifeline", { kind: "double" });
    const picked = host(armed, "pick", { category: ci, row: ri });
    expect(picked.current!.value).toBe(base * 4);
    expect(picked.current!.double).toBe(true);
    expect(hostView(picked).armedDouble).toBe(false);
  });
  it("×2 cannot be used once a cell is chosen, and only once per team", () => {
    refused(onBoard(), "tv", "lifeline", { kind: "double" }, true);
    const armed = host(toBoard(), "lifeline", { kind: "double" });
    expect(act(armed, "x", true, "lifeline", { kind: "double" }, ctx)).toBeNull();
  });
  it("×2 on a double cell stacks to four times the base value", () => {
    const s = toBoard();
    const ci = s.board!.cells.findIndex((col) => col.some((c) => c.double));
    const ri = s.board!.cells[ci].findIndex((c) => c.double);
    const armed = host(s, "lifeline", { kind: "double" });
    const picked = host(armed, "pick", { category: ci, row: ri });
    expect(picked.current!.value).toBe(s.board!.cells[ci][ri].value * 4);
    expect(hostView(picked).armedDouble).toBe(false);
  });
  it("a double cell picked without ×2 is worth twice its base value", () => {
    const s = toBoard();
    const ci = s.board!.cells.findIndex((col) => col.some((c) => c.double));
    const ri = s.board!.cells[ci].findIndex((c) => c.double);
    const picked = host(s, "pick", { category: ci, row: ri });
    expect(picked.current!.value).toBe(s.board!.cells[ci][ri].value * 2);
  });
  it("each lifeline is once per team, host only, and Run and Call only while answering", () => {
    const s = onBoard();
    const used = host(s, "lifeline", { kind: "call" });
    expect(act(used, "x", true, "lifeline", { kind: "call" }, ctx)).toBeNull();
    refused(s, teamOf(s, s.board!.turn), "lifeline", { kind: "run" });
    refused(s, "x", "lifeline", { kind: "run" });
    expect(act(s, "x", true, "lifeline", { kind: "bogus" }, ctx)).toBeNull();
    refused(toBoard(), "tv", "lifeline", { kind: "run" }, true);
  });
});

describe("answer timer (BIZ-015)", () => {
  it("the answer timer is informational: at zero nothing ends the answer or scores (owner decision, 8 Dec 2026)", () => {
    const s = play(start(), "p0", "buzz");
    const endsAt = s.current!.endsAt;
    const late = act(s, "tv", true, "timeout", undefined, { now: endsAt + 60_000, rng: createRng(1) });
    expect(late).toBeNull();
    expect(s.current!.stage).toBe("answer");
  });
});
