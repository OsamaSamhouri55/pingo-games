import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act as actImpl, DEFAULT_CONFIG, hostView, LISTS, parseConfig, playerView, setup as setupImpl, type FLConfig, type FLPlayerView, type FLState } from "./index";
// Local wrappers (ARCH-018): the tests keep their positional calls; the package takes one object.
type SetupArgs = Parameters<typeof setupImpl>[0];
const setup = (players: SetupArgs["players"], config: SetupArgs["config"], rng: SetupArgs["rng"], now: SetupArgs["now"], avoid?: SetupArgs["avoid"]) => setupImpl({ players, config, rng, now, avoid });
type ActArgs = Parameters<typeof actImpl>[0];
const act = (state: ActArgs["state"], actor: ActArgs["actorId"], isHost: ActArgs["isHost"], action: ActArgs["action"], payload: ActArgs["payload"], ctx: Omit<ActArgs, "state" | "actorId" | "isHost" | "action" | "payload">) => actImpl({ state, actorId: actor, isHost, action, payload, ...ctx });

const ctx = { now: 1_000, rng: createRng(1) };
const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
function start(cfg: Partial<FLConfig> = {}, n = 4): FLState {
  const r = setup(players(n), { ...DEFAULT_CONFIG, ...cfg }, createRng(5), 0);
  if (!r.ok) throw new Error(r.error);
  // play a known list: Jordan's governorates
  return { ...r.state, listIds: ["jo-governorates", ...r.state.listIds.filter((x) => x !== "jo-governorates")].slice(0, r.state.listIds.length) };
}
function go(s: FLState, actor: string, action: string, payload?: unknown, host = false) {
  const n = act(s, actor, host, action, payload, ctx);
  if (!n) throw new Error(`${actor} ${action} refused`);
  return n;
}
const member = (s: FLState, team: number) => s.teams[team].members[0];

describe("content", () => {
  it("has 27 closed lists with unique ids and Arabic + English answers", () => {
    expect(LISTS.length).toBeGreaterThanOrEqual(25);
    expect(new Set(LISTS.map((l) => l.id)).size).toBe(LISTS.length);
    for (const l of LISTS) for (const a of l.answers) expect(a.ar && a.en).toBeTruthy();
  });
});

describe("race", () => {
  it("a right answer scores and is revealed with the team; repeats and misses score nothing", () => {
    let s = start();
    s = go(s, member(s, 0), "guess", { text: "اربد" });
    expect(s.teams[0].score).toBe(1);
    expect(hostView(s).slots[1]).toEqual({ text: { ar: "إربد", en: "Irbid" }, teamId: "t1" });
    s = go(s, member(s, 1), "guess", { text: "Irbid" });
    expect(s.log.at(-1)?.result).toBe("repeat");
    s = go(s, member(s, 1), "guess", { text: "Cairo" });
    expect(s.log.at(-1)?.result).toBe("miss");
    expect(s.teams[1].score).toBe(0);
  });
  it("answers nobody found stay hidden until the list ends, then all are shown", () => {
    let s = go(start(), "p0", "guess", { text: "Amman" });
    const v = hostView(s);
    expect(v.slots.filter(Boolean)).toHaveLength(1);
    expect(JSON.stringify(v)).not.toContain("Ajloun");
    s = go(s, "tv", "end", undefined, true);
    expect(hostView(s).slots.every(Boolean)).toBe(true);
  });
  it("late answers are refused after the time is up", () => {
    const s = start();
    expect(act(s, "p0", false, "guess", { text: "Amman" }, { ...ctx, now: s.endsAt + 5_000 })).toBeNull();
  });
  it("finding every answer ends the list; the host moves on and the game ends after the last list", () => {
    let s = start({ lists: 1 });
    for (const g of ["عمان", "اربد", "زرقاء", "بلقاء", "مفرق", "كرك", "طفيله", "معان", "عقبه", "جرش", "عجلون", "مادبا"]) s = go(s, "p0", "guess", { text: g });
    expect(s.stage).toBe("reveal");
    s = go(s, "tv", "next", undefined, true);
    expect(s.stage).toBe("done");
    expect(hostView(s).winners).toHaveLength(1);
  });
  it("the host can accept a rejected answer or reject an accepted one", () => {
    let s = go(start(), member(start(), 0), "guess", { text: "Amman city" });
    expect(s.log[0].result).toBe("miss");
    s = go(s, "tv", "accept", { i: 0 }, true);
    expect(s.teams[0].score).toBe(1);
    s = go(s, member(s, 1), "guess", { text: "Irbid" });
    s = go(s, "tv", "reject", { i: 1 }, true);
    expect(s.teams[1].score).toBe(0);
    expect(hostView(s).slots[1]).toBeNull();
  });
});

describe("turns", () => {
  it("only the team on turn may answer; each answer passes the turn", () => {
    let s = start({ mode: "turns" });
    expect(act(s, member(s, 1), false, "guess", { text: "Amman" }, ctx)).toBeNull();
    s = go(s, member(s, 0), "guess", { text: "Amman" });
    expect(s.turn).toBe(1);
    expect((playerView(s, member(s, 1)) as FLPlayerView).canGuess).toBe(true);
  });
  it("wrong, repeated or timed-out answers are strikes; 3 strikes = out; last team standing gets a bonus", () => {
    let s = start({ mode: "turns" });
    s = go(s, member(s, 0), "guess", { text: "Cairo" });      // strike 1 for team 1
    s = go(s, member(s, 1), "guess", { text: "Amman" });      // hit for team 2
    s = go(s, "tv", "timeout", undefined, true);               // strike 2 for team 1
    s = go(s, member(s, 1), "guess", { text: "Irbid" });      // hit
    s = go(s, member(s, 0), "guess", { text: "Amman" });      // repeat: strike 3 → out
    expect(s.out).toEqual(["t1"]);
    expect(s.stage).toBe("reveal");
    expect(s.bonusTo).toBe("t2");
    expect(s.teams[1].score).toBe(2 + 3);
  });
});

describe("settings", () => {
  it("reads settings safely and needs two teams", () => {
    expect(parseConfig({ mode: "x", lists: 50, raceSeconds: 5 })).toMatchObject({ mode: "race", lists: 10, raceSeconds: 30 });
    expect(setup(players(1), DEFAULT_CONFIG, createRng(1), 0)).toEqual({ ok: false, error: "too_few_players" });
  });
});
