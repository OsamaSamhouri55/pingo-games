import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import * as auto from "./auto";
// Local wrappers (ARCH-018): the tests keep their positional calls; the module takes one object.
const setupAuto = (players: Parameters<typeof auto.setup>[0]["players"], counts: Parameters<typeof auto.setup>[0]["counts"], rules: Parameters<typeof auto.setup>[0]["rules"], rng: Parameters<typeof auto.setup>[0]["rng"]) => auto.setup({ players, counts, rules, rng });
const actAuto = (state: Parameters<typeof auto.act>[0]["state"], actorId: string, isHost: boolean, action: string, payload: unknown, ctx: Omit<Parameters<typeof auto.act>[0], "state" | "actorId" | "isHost" | "action" | "payload">) => auto.act({ state, actorId, isHost, action, payload, ...ctx });
import { SPECIAL_ROLES, type MafiaRole, type RoleCounts } from "./roles";

const ctx = { now: 1_000, rng: createRng(1) };

// A game where p0, p1, … hold exactly the given roles, so each test reads clearly.
function game(roles: MafiaRole[], rules: Partial<auto.AppRules> = {}): auto.AppState {
  const players = roles.map((_, i) => ({ id: `p${i}`, name: `P${i}` }));
  const counts = Object.fromEntries(SPECIAL_ROLES.map((r) => [r, roles.filter((x) => x === r).length])) as RoleCounts;
  const r = setupAuto(players, counts, { ...auto.DEFAULT_RULES, ...rules }, createRng(7));
  if (!r.ok) throw new Error(r.error);
  return { ...r.state, roles: Object.fromEntries(roles.map((role, i) => [`p${i}`, role])) };
}

function act(s: auto.AppState, actor: string, action: string, payload?: unknown, host = false): auto.AppState {
  const next = actAuto(s, actor, host, action, payload, ctx);
  if (!next) throw new Error(`rejected: ${actor} ${action} ${JSON.stringify(payload)}`);
  return next;
}
const refused = (s: auto.AppState, actor: string, action: string, payload?: unknown) =>
  expect(actAuto(s, actor, false, action, payload, ctx)).toBeNull();
const host = (s: auto.AppState) => act(s, "tv", "advance", undefined, true);

// Confirm the given night choices; anyone else does nothing and the host stops waiting.
function night(s: auto.AppState, choices: Record<string, { target?: string | null; silence?: string }>) {
  for (const [id, c] of Object.entries(choices)) s = act(s, id, "night", { ...c, confirm: true });
  return s.phase === "night" ? host(s) : s;
}
// Day with no nominations → next night.
const skipDay = (s: auto.AppState) => host(host(host(s)));
function dayVote(s: auto.AppState, nominations: [string, string][], votes: [string, string][]) {
  s = host(s); // day → nominate
  for (const [by, t] of nominations) s = act(s, by, "nominate", { target: t });
  s = host(s); // → defence
  while (s.phase === "defence") s = host(s);
  for (const [voter, t] of votes) s = act(s, voter, "vote", { target: t });
  return s; // the vote resolves by itself once every eligible voter has voted
}
const view = (s: auto.AppState, id: string) => auto.playerView(s, id) as auto.AppPlayerView;

describe("setup", () => {
  it("deals a role to every player and starts at night (no narrator seat)", () => {
    const players = Array.from({ length: 8 }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
    const counts: RoleCounts = { mafia: 2, secretMafia: 0, mafiaJack: 0, sheikh: 1, queen: 1, sniper: 0, citizenJack: 0 };
    const r = setupAuto(players, counts, auto.DEFAULT_RULES, createRng(3));
    expect(r.ok && Object.keys(r.state.roles)).toHaveLength(8);
    expect(r.ok && r.state.phase).toBe("night");
  });
  it("refuses a setup where the Mafia would already have won", () => {
    const players = Array.from({ length: 4 }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
    const counts: RoleCounts = { mafia: 2, secretMafia: 0, mafiaJack: 0, sheikh: 0, queen: 0, sniper: 0, citizenJack: 0 };
    expect(setupAuto(players, counts, auto.DEFAULT_RULES, createRng(1))).toEqual({ ok: false, error: "too_many_mafia" });
  });
  it("reads the host's rules safely", () => {
    const r = auto.parseRules({ discussionMinutes: 999, voteRule: "hack", silencedCanVote: "yes", queenSelfSave: "always" });
    expect(r.discussionMinutes).toBe(15);
    expect(r.voteRule).toBe("majority");
    expect(r.silencedCanVote).toBe(false);
    expect(r.queenSelfSave).toBe("always");
  });
});

describe("night", () => {
  const five: MafiaRole[] = ["mafia", "citizen", "citizen", "citizen", "citizen"];

  it("resolves only when every living player has confirmed", () => {
    let s = act(game(five), "p0", "night", { target: "p1", confirm: true });
    for (const id of ["p1", "p2", "p3"]) s = act(s, id, "night", { target: "p0", confirm: true });
    expect(s.phase).toBe("night");
    s = act(s, "p4", "night", { target: "p0", confirm: true });
    expect(s.phase).toBe("day");
    expect(s.nightDeaths).toEqual(["p1"]);
  });
  it("Mafia cannot target its own team, and only confirmed choices count", () => {
    const s = game(["mafia", "secretMafia", "citizen", "citizen", "citizen", "citizen", "citizen"]);
    refused(s, "p0", "night", { target: "p1" });
    const unconfirmed = act(s, "p0", "night", { target: "p2" });
    expect(host(unconfirmed).nightDeaths).toEqual([]);
  });
  it("a player with a night action cannot confirm without choosing; citizens just confirm", () => {
    refused(game(five), "p0", "night", { confirm: true });
    expect(actAuto(game(five), "p1", false, "night", { confirm: true }, ctx)?.night.p1.confirmed).toBe(true);
  });
  it("the Queen (البنت) blocks the kill", () => {
    const s = night(game(["mafia", "queen", "citizen", "citizen", "citizen"]), { p0: { target: "p2" }, p1: { target: "p2" } });
    expect(s.alive.p2).toBe(true);
    expect(s.nightDeaths).toEqual([]);
  });
  it("Queen self-save: once by default", () => {
    let s = game(["mafia", "queen", "citizen", "citizen", "citizen"], { queenSameTargetTwice: true });
    s = skipDay(night(s, { p1: { target: "p1" } }));
    refused(s, "p1", "night", { target: "p1" });
  });
  it("Queen self-save: alternate means any night except right after she protected herself", () => {
    expect(auto.parseRules({ queenSelfSave: "alternate" }).queenSelfSave).toBe("alternate");
    let s = game(["mafia", "queen", "citizen", "citizen", "citizen"], { queenSelfSave: "alternate", queenSameTargetTwice: true });
    expect(actAuto(s, "p1", false, "night", { target: "p1" }, ctx)).not.toBeNull();
    s = skipDay(night(s, { p1: { target: "p1" } }));
    refused(s, "p1", "night", { target: "p1" });
    s = skipDay(night(s, { p1: { target: "p2" } }));
    expect(actAuto(s, "p1", false, "night", { target: "p1" }, ctx)).not.toBeNull();
  });
  it("Queen self-save: never / always", () => {
    refused(game(["mafia", "queen", "citizen", "citizen", "citizen"], { queenSelfSave: "never" }), "p1", "night", { target: "p1" });
    let s = game(["mafia", "queen", "citizen", "citizen", "citizen"], { queenSelfSave: "always", queenSameTargetTwice: true });
    s = skipDay(night(s, { p1: { target: "p1" } }));
    expect(actAuto(s, "p1", false, "night", { target: "p1" }, ctx)).not.toBeNull();
  });
  it("the Queen cannot protect the same player two nights in a row unless allowed", () => {
    const roles: MafiaRole[] = ["mafia", "queen", "citizen", "citizen", "citizen"];
    const s = skipDay(night(game(roles), { p1: { target: "p2" } }));
    refused(s, "p1", "night", { target: "p2" });
    const allowed = skipDay(night(game(roles, { queenSameTargetTwice: true }), { p1: { target: "p2" } }));
    expect(actAuto(allowed, "p1", false, "night", { target: "p2" }, ctx)).not.toBeNull();
  });
  it("Sheikh: the Secret Mafia (شيخ المافيا) shows as Not Mafia; Mafia and Mafia Jack show as Mafia", () => {
    let s = game(["sheikh", "secretMafia", "mafia", "mafiaJack", "citizen", "citizen", "citizen", "citizen", "citizen"]);
    s = skipDay(night(s, { p0: { target: "p1" } }));
    s = skipDay(night(s, { p0: { target: "p2" } }));
    s = night(s, { p0: { target: "p3" } });
    expect(s.checks.p0.map((c) => c.mafia)).toEqual([false, true, true]);
  });
  it("Sniper hitting the Mafia: only the target dies", () => {
    const s = night(game(["mafia", "sniper", "citizen", "citizen", "citizen", "mafia", "citizen"]), { p1: { target: "p0" } });
    expect(s.alive.p0).toBe(false);
    expect(s.alive.p1).toBe(true);
  });
  it("Sniper hitting a citizen: both die", () => {
    const s = night(game(["mafia", "sniper", "citizen", "citizen", "citizen", "citizen", "citizen"]), { p1: { target: "p2" } });
    expect(s.alive.p2).toBe(false);
    expect(s.alive.p1).toBe(false);
  });
  it("the Sniper has one bullet per game", () => {
    const s = skipDay(night(game(["mafia", "sniper", "citizen", "citizen", "citizen", "mafia", "citizen"]), { p1: { target: "p0" } }));
    expect(view(s, "p1").bulletUsed).toBe(true);
    expect(view(s, "p1").night?.prompts).toEqual([]); // nothing left to do at night: just Ready
  });
  it("the Queen blocks the bullet only when that rule is on", () => {
    const roles: MafiaRole[] = ["mafia", "sniper", "queen", "citizen", "citizen", "citizen", "citizen"];
    const choices = { p1: { target: "p3" }, p2: { target: "p3" } };
    const normal = night(game(roles), choices);
    expect([normal.alive.p3, normal.alive.p1]).toEqual([false, false]);
    const blocked = night(game(roles, { sniperBlockedByQueen: true }), choices);
    expect([blocked.alive.p3, blocked.alive.p1]).toEqual([true, true]);
  });
  it("a Mafia vote tie is broken at random among the tied", () => {
    const s = night(game(["mafia", "mafia", "citizen", "citizen", "citizen", "citizen", "citizen"]), { p0: { target: "p2" }, p1: { target: "p3" } });
    expect(s.nightDeaths).toHaveLength(1);
    expect(["p2", "p3"]).toContain(s.nightDeaths[0]);
  });
});

describe("Mafia Jack (ولد المافيا) silence", () => {
  const six: MafiaRole[] = ["mafiaJack", "citizen", "citizen", "citizen", "citizen", "citizen"];

  it("the silenced player is shown and cannot nominate or vote by default", () => {
    let s = night(game(six), { p0: { silence: "p1", target: "p2" } });
    expect(auto.hostView(s).players.find((p) => p.id === "p1")?.silenced).toBe(true);
    expect(view(s, "p1").me.silenced).toBe(true);
    s = host(s);
    refused(s, "p1", "nominate", { target: "p0" });
    s = act(act(s, "p3", "nominate", { target: "p0" }), "p4", "nominate", { target: "p0" });
    s = host(host(s));
    expect(s.phase).toBe("vote");
    refused(s, "p1", "vote", { target: "p0" });
  });
  it("with silencedCanVote the silenced player votes", () => {
    let s = night(game(six, { silencedCanVote: true }), { p0: { silence: "p1", target: "p2" } });
    s = host(s);
    s = act(act(s, "p3", "nominate", { target: "p0" }), "p4", "nominate", { target: "p0" });
    s = host(host(s));
    expect(actAuto(s, "p1", false, "vote", { target: "p0" }, ctx)).not.toBeNull();
  });
  it("cannot silence the same player two nights in a row by default", () => {
    const s = skipDay(night(game(six), { p0: { silence: "p1", target: "p2" } }));
    refused(s, "p0", "night", { silence: "p1" });
  });
});

describe("Citizen Jack (ولد المواطنين)", () => {
  it("killed at night, he takes someone before dawn while the table still sees the night", () => {
    let s = night(game(["mafia", "citizenJack", "citizen", "citizen", "citizen", "citizen", "mafia"]), { p0: { target: "p1" }, p6: { target: "p1" } });
    expect(s.phase).toBe("revenge");
    expect(auto.hostView(s).phase).toBe("night");
    expect(auto.hostView(s).players.find((p) => p.id === "p1")?.alive).toBe(true);
    expect(view(s, "p2").night?.choice?.confirmed).toBe(true);
    refused(s, "p2", "revenge", { target: "p0" });
    s = act(s, "p1", "revenge", { target: "p0" });
    expect(s.phase).toBe("day");
    expect([...s.nightDeaths].sort()).toEqual(["p0", "p1"]);
  });
  it("with trigger 'voted only', a night death takes nobody", () => {
    const s = night(game(["mafia", "citizenJack", "citizen", "citizen", "citizen"], { jackTrigger: "voted" }), { p0: { target: "p1" } });
    expect(s.phase).toBe("day");
  });
  it("killed by the Sniper, he also takes someone", () => {
    const s = night(game(["mafia", "sniper", "citizenJack", "citizen", "citizen", "citizen", "mafia"]), { p1: { target: "p2" } });
    expect(s.phase).toBe("revenge");
    expect(s.revenge?.pending).toEqual(["p2"]);
  });
  it("voted out, he takes someone; here the last Mafia, so the citizens win", () => {
    let s = night(game(["mafia", "citizenJack", "citizen", "citizen", "citizen"]), {});
    s = dayVote(s, [["p0", "p1"], ["p2", "p1"]], [["p0", "p1"], ["p2", "p1"], ["p3", "p1"], ["p4", "p1"], ["p1", "skip"]]);
    expect(s.phase).toBe("revenge");
    expect(auto.hostView(s).revengeBy).toBe("p1");
    s = act(s, "p1", "revenge", { target: "p0" });
    expect(s.phase).toBe("ended");
    expect(s.winner).toBe("citizens");
  });
});

describe("day vote", () => {
  const six: MafiaRole[] = ["mafia", "citizen", "citizen", "citizen", "citizen", "citizen"];
  const noms: [string, string][] = [["p1", "p0"], ["p2", "p0"], ["p3", "p1"], ["p4", "p1"]];

  it("a nominee needs a second by default", () => {
    let s = night(game(six), {});
    s = host(act(host(s), "p1", "nominate", { target: "p0" }));
    expect(s.result?.reason).toBe("no_nominees");
    let one = night(game(six, { needSecond: false }), {});
    one = host(act(host(one), "p1", "nominate", { target: "p0" }));
    expect(one.phase).toBe("defence");
  });
  it("majority rule: the leader needs more than half of the living voters", () => {
    const s = dayVote(night(game(six), {}), noms, [["p1", "p0"], ["p2", "p0"], ["p3", "p0"], ["p4", "p1"], ["p5", "p1"], ["p0", "skip"]]);
    expect(s.result?.reason).toBe("no_majority");
    expect(s.alive.p0).toBe(true);
  });
  it("plurality rule: the leader is out (and the last Mafia out means the citizens win)", () => {
    const s = dayVote(night(game(six, { voteRule: "plurality" }), {}), noms, [["p1", "p0"], ["p2", "p0"], ["p3", "p0"], ["p4", "p1"], ["p5", "p1"], ["p0", "skip"]]);
    expect(s.alive.p0).toBe(false);
    expect(s.winner).toBe("citizens");
  });
  it("a tie goes to one revote between the tied, then nobody", () => {
    const votes: [string, string][] = [["p1", "p0"], ["p2", "p0"], ["p3", "p0"], ["p4", "p1"], ["p5", "p1"], ["p0", "p1"]];
    let s = dayVote(night(game(six), {}), noms, votes);
    expect(s.phase).toBe("vote");
    expect(s.vote?.revote).toBe(true);
    for (const [voter, t] of votes) s = act(s, voter, "vote", { target: t });
    expect(s.result?.reason).toBe("tie");
    expect(s.result?.eliminated).toBeNull();
  });
  it("tieRule 'nobody': a tie ends the vote at once", () => {
    const s = dayVote(night(game(six, { tieRule: "nobody" }), {}), noms, [["p1", "p0"], ["p2", "p0"], ["p3", "p0"], ["p4", "p1"], ["p5", "p1"], ["p0", "p1"]]);
    expect(s.phase).toBe("result");
    expect(s.result?.reason).toBe("tie");
  });
  it("votes are final and the tally is hidden until everyone has voted", () => {
    let s = host(host(act(act(host(night(game(six), {})), "p1", "nominate", { target: "p0" }), "p2", "nominate", { target: "p0" })));
    expect(s.phase).toBe("vote");
    s = act(s, "p1", "vote", { target: "p0" });
    refused(s, "p1", "vote", { target: "skip" });
    expect(JSON.stringify(auto.hostView(s))).not.toContain('"votes"');
    expect(auto.hostView(s).ready).toEqual({ done: 1, total: 6 });
  });
});

describe("win checks", () => {
  it("the Mafia wins at parity after a night", () => {
    let s = night(game(["mafia", "citizen", "citizen", "citizen"]), { p0: { target: "p1" } });
    expect(s.phase).toBe("day");
    s = night(skipDay(s), { p0: { target: "p2" } });
    expect(s.phase).toBe("ended");
    expect(s.winner).toBe("mafia");
  });
});

describe("hidden information", () => {
  const ten: MafiaRole[] = ["mafia", "secretMafia", "mafiaJack", "sheikh", "queen", "sniper", "citizenJack", "citizen", "citizen", "citizen"];
  const citizens = ["p3", "p4", "p5", "p6", "p7", "p8", "p9"];

  function noLeaks(s: auto.AppState) {
    for (const id of citizens.filter((x) => s.alive[x])) {
      const v = view(s, id);
      const json = JSON.stringify(v);
      expect((json.match(/"role"/g) ?? []).length).toBe(1); // only their own
      expect(json).not.toContain('"team"');
      expect(v.teammates).toEqual([]);
      expect(v.night?.teamPicks ?? []).toEqual([]);
    }
  }

  it("no non-Mafia player ever receives Mafia identities, at night or in the day", () => {
    let s = act(game(ten), "p0", "night", { target: "p7" }); // an unconfirmed Mafia pick
    noLeaks(s);
    s = night(s, { p0: { target: "p7" }, p1: { target: "p7" }, p2: { silence: "p8", target: "p7" }, p3: { target: "p1" } });
    expect(s.phase).toBe("day");
    noLeaks(s);
  });
  it("Mafia-team members see each other and each other's picks", () => {
    const s = act(game(ten), "p0", "night", { target: "p7" });
    const v = view(s, "p1");
    expect(v.teammates.map((m) => m.id).sort()).toEqual(["p0", "p2"]);
    expect(v.night?.teamPicks.find((p) => p.id === "p0")?.target).toBe("p7");
  });
  it("only the Sheikh sees the check result", () => {
    const s = night(game(ten), { p3: { target: "p1" } });
    expect(view(s, "p3").checks).toEqual([{ round: 1, targetId: "p1", mafia: false }]);
    for (const id of ["p0", "p4", "p7"]) expect(view(s, id).checks).toEqual([]);
  });
  it("the TV shows no roles while the game runs, and all of them at the end", () => {
    let s = night(game(ten), { p0: { target: "p7" }, p1: { target: "p7" }, p2: { silence: "p8", target: "p7" } });
    const tv = JSON.stringify(auto.hostView(s));
    expect(tv).not.toContain('"role"');
    expect(tv).not.toContain('"team"');
    s = act(s, "tv", "end", undefined, true);
    expect(auto.hostView(s).players.every((p) => p.role)).toBe(true);
  });
  it("revealRoleOnDeath shows the team or the role of the dead on the TV", () => {
    const kill = { p0: { target: "p7" }, p1: { target: "p7" }, p2: { silence: "p8", target: "p7" } };
    const team = night(game(ten, { revealRoleOnDeath: "team" }), kill);
    expect(auto.hostView(team).players.find((p) => p.id === "p7")).toMatchObject({ team: "citizens" });
    const full = night(game(ten, { revealRoleOnDeath: "full" }), kill);
    expect(auto.hostView(full).players.find((p) => p.id === "p7")).toMatchObject({ role: "citizen" });
  });
  it("dead players see every role only when deadSeeRoles is on", () => {
    const kill = { p0: { target: "p7" }, p1: { target: "p7" }, p2: { silence: "p8", target: "p7" } };
    expect(view(night(game(ten), kill), "p7").players.every((p) => p.role)).toBe(true);
    const json = JSON.stringify(view(night(game(ten, { deadSeeRoles: false }), kill), "p7"));
    expect((json.match(/"role"/g) ?? []).length).toBe(1);
  });
});

describe("host controls", () => {
  it("only the host can move the game on", () => {
    const s = game(["mafia", "citizen", "citizen", "citizen", "citizen"]);
    refused(s, "p1", "advance");
    expect(host(s).phase).toBe("day");
  });
  it("the host can add a minute to the discussion", () => {
    const s = night(game(["mafia", "citizen", "citizen", "citizen", "citizen"]), {});
    expect(act(s, "tv", "extend", undefined, true).dayEndsAt).toBe(s.dayEndsAt + 60_000);
  });
});
