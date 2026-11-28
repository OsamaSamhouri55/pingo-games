import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act, hostView, parseConfig, playerView, pointsFor, setup } from "./index";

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
    expect(setup(PLAYERS, { rounds: 99 }, createRng(1)).ok).toBe(false);
  });

  it("splits players into two teams and gives every round a giver", () => {
    const s = start();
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
