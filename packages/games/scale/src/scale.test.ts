import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act as actImpl, hostView, parseConfig, playerView, pointsFor, setup as setupImpl, thirdOf } from "./index";
// Local wrappers (ARCH-018): the tests keep their positional calls; the package takes one object.
type SetupArgs = Parameters<typeof setupImpl>[0];
const setup = (players: SetupArgs["players"], config: SetupArgs["config"], rng: SetupArgs["rng"]) => setupImpl({ players, config, rng });
type ActArgs = Parameters<typeof actImpl>[0];
const act = (state: ActArgs["state"], actor: ActArgs["actorId"], isHost: ActArgs["isHost"], action: ActArgs["action"], payload: ActArgs["payload"], ctx: Omit<ActArgs, "state" | "actorId" | "isHost" | "action" | "payload">) => actImpl({ state, actorId: actor, isHost, action, payload, ...ctx });

const PLAYERS = [1, 2, 3, 4].map((i) => ({ id: `p${i}`, name: `P${i}` }));
const start = (seed = 3, rounds = 3) => {
  const r = setup(PLAYERS, parseConfig({ rounds }), createRng(seed));
  if (!r.ok) throw new Error(r.error);
  return r.state;
};
const now = 0;

describe("scale (المقياس)", () => {
  it("needs at least three players and at most the number of spectra", () => {
    expect(setup(PLAYERS.slice(0, 2), parseConfig({}), createRng(1)).ok).toBe(false);
    expect(setup(PLAYERS, { rounds: 99, seconds: 45, hint: true, teams: 0 }, createRng(1)).ok).toBe(false);
  });

  it("splits players into two teams when asked, and gives every round a giver", () => {
    const r = setup(PLAYERS, parseConfig({ teams: 2 }), createRng(1));
    if (!r.ok) throw new Error(r.error);
    const s = r.state;
    expect(s.teams).toHaveLength(2);
    expect(s.rounds.every((r) => PLAYERS.some((p) => p.id === r.giverId))).toBe(true);
    expect(s.rounds.every((r) => r.target >= 5 && r.target <= 95)).toBe(true);
  });

  it("scores closer marks higher", () => {
    expect(pointsFor(0)).toBe(4);
    expect(pointsFor(6)).toBe(3);
    expect(pointsFor(12)).toBe(2);
    expect(pointsFor(13)).toBe(0);
  });

  it("runs clue → guess → reveal → next and ends after the last round", () => {
    let s = start(5, 1);
    const giver = s.rounds[0].giverId;
    const team1 = s.teams[0];
    const guesser = team1.members.find((m) => m !== giver) ?? team1.members[0];
    const target = s.rounds[0].target;
    s = act(s, giver, false, "clue", {}, { now })!;
    s = act(s, guesser, false, "guess", { position: target }, { now })!;
    s = act(s, "host", true, "reveal", {}, { now })!;
    expect(s.teams.find((t) => t.id === team1.id)!.score).toBe(4);
    s = act(s, "host", true, "next", {}, { now })!;
    expect(s.done).toBe(true);
  });

  it("refuses actions out of order and from the wrong player", () => {
    const s = start(5, 1);
    const giver = s.rounds[0].giverId;
    const other = PLAYERS.find((p) => p.id !== giver)!.id;
    expect(act(s, other, false, "clue", {}, { now })).toBeNull();
    expect(act(s, giver, false, "guess", { position: 10 }, { now })).toBeNull();
    expect(act(s, other, false, "guess", { position: 150 }, { now })).toBeNull();
    expect(act(s, "host", true, "reveal", {}, { now })).toBeNull();
  });

  it("never lets a player see the target unless they are the giver", () => {
    const s = start();
    const giver = s.rounds[0].giverId;
    const target = String(s.rounds[0].target);
    for (const p of PLAYERS) {
      const json = JSON.stringify(playerView(s, p.id));
      if (p.id === giver) expect(json).toContain(`"target":${target}`);
      else expect(json).not.toContain(`"target":${target}`);
    }
    expect(JSON.stringify(hostView(s))).not.toContain(`"target"`);
  });

  it("keeps the marks secret until the reveal", () => {
    let s = start(5, 1);
    const giver = s.rounds[0].giverId;
    const guesser = s.teams[0].members.find((m) => m !== giver) ?? s.teams[0].members[0];
    s = act(s, giver, false, "clue", {}, { now })!;
    s = act(s, guesser, false, "guess", { position: 42 }, { now })!;
    expect(JSON.stringify(hostView(s))).not.toContain("42");
    expect(playerView(s, guesser).kind).toBe("player");
    expect((playerView(s, guesser) as { me: { myGuess: number } }).me.myGuess).toBe(42);
    s = act(s, "host", true, "reveal", {}, { now })!;
    expect(hostView(s).reveal?.marks[0].position).toBe(42);
  });
});

describe("settings: individual or teams, timer and hint (design: setups, The Scale)", () => {
  const cfg = { rounds: 2, seconds: 45, hint: true, teams: 2 as const };
  const started = (c = cfg) => {
    const r = setup(PLAYERS, c, createRng(4));
    if (!r.ok) throw new Error(r.error);
    return act(r.state, r.state.rounds[0].giverId, false, "clue", {}, { now: 1000 })!;
  };
  it("reads the settings, with the design defaults (individual players, 45 seconds, hint on)", () => {
    expect(parseConfig({})).toMatchObject({ seconds: 45, hint: true, teams: 0 });
    expect(parseConfig({ seconds: 99, teams: 5 })).toMatchObject({ seconds: 45, teams: 0 });
  });
  it("individual play: each player is their own team, named after them", () => {
    const r = setup(PLAYERS, parseConfig({}), createRng(1));
    if (!r.ok) throw new Error(r.error);
    expect(r.state.teams).toHaveLength(PLAYERS.length);
    expect(r.state.teams.every((t) => t.members.length === 1)).toBe(true);
    expect(r.state.teams[0].name).toBe(PLAYERS.find((p) => p.id === r.state.teams[0].members[0])!.name);
  });
  it("the timer starts when guessing starts; the timeout scores the markers placed, only after the time", () => {
    const s = started();
    expect(s.rounds[0].endsAt).toBe(1000 + 45_000);
    const guesser = s.teams[0].members.find((m) => m !== s.rounds[0].giverId)!;
    const g = act(s, guesser, false, "guess", { position: s.rounds[0].target }, { now: 2000 })!;
    expect(act(g, "tv", true, "timeout", {}, { now: 1000 + 20_000 })).toBeNull();
    const done = act(g, "tv", true, "timeout", {}, { now: 1000 + 45_000 })!;
    expect(done.rounds[0].stage).toBe("scored");
    expect(done.teams[0].score).toBe(4);
  });
  it("the hint opens after a third of the time and names the third the target is in", () => {
    const s = started();
    expect(act(s, "tv", true, "hint", {}, { now: 1000 + 10_000 })).toBeNull();
    const open = act(s, "tv", true, "hint", {}, { now: 1000 + 30_000 })!;
    expect(hostView(open).hint).toBe(thirdOf(s.rounds[0].target));
    expect(thirdOf(10)).toBe("left");
    expect(thirdOf(50)).toBe("middle");
    expect(thirdOf(90)).toBe("right");
  });
  it("the hint setting off: no hint", () => {
    const s = started({ ...cfg, hint: false });
    expect(act(s, "tv", true, "hint", {}, { now: 1000 + 30_000 })).toBeNull();
  });
  it("the target stays hidden from everyone but the giver until the reveal, even with the hint open", () => {
    const s = act(started(), "tv", true, "hint", {}, { now: 1000 + 30_000 })!;
    const other = s.teams[0].members.find((m) => m !== s.rounds[0].giverId)!;
    expect((playerView(s, other) as { me: { target: number | null } }).me.target).toBeNull();
    expect(JSON.stringify(hostView(s))).not.toContain(`"target":${s.rounds[0].target}`);
  });
});
