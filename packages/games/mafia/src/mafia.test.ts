import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act as actImpl, hostView, MAFIA_TEAM, playerView, setup as setupImpl, suggestCounts, winner, type MafiaState, type RoleCounts } from "./index";
// Local wrappers (ARCH-018): the tests keep their positional calls; the module takes one object.
type SetupArgs = Parameters<typeof setupImpl>[0];
const setup = (players: SetupArgs["players"], config: SetupArgs["config"], rng: SetupArgs["rng"]) => setupImpl({ players, config, rng });
type ActArgs = Parameters<typeof actImpl>[0];
const act = (state: ActArgs["state"], actorId: string, action: string, payload: unknown) => actImpl({ state, actorId, action, payload });

const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Player ${i}` }));
const zero: RoleCounts = { mafia: 0, secretMafia: 0, mafiaJack: 0, sheikh: 0, queen: 0, sniper: 0, citizenJack: 0 };

function deal(n: number, counts: RoleCounts, seed = 1): MafiaState {
  const r = setup(players(n), { counts, narratorId: "p0" }, createRng(seed));
  if (!r.ok) throw new Error(r.error);
  return r.state;
}

describe("setup", () => {
  it("deals exactly the chosen roles and fills the rest with citizens; narrator gets no role", () => {
    const s = deal(9, { ...zero, mafia: 2, secretMafia: 1, sheikh: 1, queen: 1 });
    const roles = Object.values(s.roles);
    expect(roles).toHaveLength(8);
    expect(s.roles.p0).toBeUndefined();
    expect(roles.filter((r) => r === "mafia")).toHaveLength(2);
    expect(roles.filter((r) => r === "secretMafia")).toHaveLength(1);
    expect(roles.filter((r) => r === "citizen")).toHaveLength(3);
  });
  it("rejects a setup with no Mafia team, too many roles, or too few players", () => {
    expect(setup(players(8), { counts: { ...zero, sheikh: 1 }, narratorId: "p0" }, createRng(1))).toEqual({ ok: false, error: "no_mafia" });
    expect(setup(players(5), { counts: { ...zero, mafia: 5 }, narratorId: "p0" }, createRng(1))).toEqual({ ok: false, error: "too_many_roles" });
    expect(setup(players(4), { counts: { ...zero, mafia: 1 }, narratorId: "p0" }, createRng(1))).toEqual({ ok: false, error: "too_few_players" });
  });
  it("suggests about one Mafia-team member per 3–4 players", () => {
    for (const n of [6, 8, 10, 14, 20]) {
      const c = suggestCounts(n);
      const team = c.mafia + c.secretMafia + c.mafiaJack;
      expect(team).toBeGreaterThanOrEqual(Math.floor(n / 4));
      expect(team).toBeLessThanOrEqual(Math.ceil(n / 3));
    }
  });
  it("the same seed deals the same roles (seeded, reproducible)", () => {
    const counts = { ...zero, mafia: 2, sheikh: 1 };
    expect(deal(8, counts, 42).roles).toEqual(deal(8, counts, 42).roles);
  });
});

describe("hidden information", () => {
  const s = deal(10, { ...zero, mafia: 2, secretMafia: 1, sheikh: 1, queen: 1, sniper: 1 }, 7);
  const ids = s.players.map((p) => p.id);
  const mafiaIds = ids.filter((id) => MAFIA_TEAM.has(s.roles[id]));
  const citizenIds = ids.filter((id) => !MAFIA_TEAM.has(s.roles[id]));

  it("the TV never receives roles while the game runs", () => {
    expect(JSON.stringify(hostView(s))).not.toMatch(/"role"/);
  });
  it("no non-Mafia player ever receives Mafia identities", () => {
    for (const id of citizenIds) {
      const v = playerView(s, id);
      const json = JSON.stringify(v);
      expect(v.kind).toBe("player");
      if (v.kind === "player") expect(v.teammates).toEqual([]);
      // the only role in the payload is the viewer's own
      expect((json.match(/"role"/g) ?? []).length).toBe(1);
    }
  });
  it("Mafia-team members see each other", () => {
    for (const id of mafiaIds) {
      const v = playerView(s, id);
      if (v.kind !== "player") throw new Error("expected player view");
      expect(v.teammates).toHaveLength(mafiaIds.length - 1);
    }
  });
  it("only the narrator sees every role", () => {
    const v = playerView(s, "p0");
    expect(v.kind).toBe("narrator");
    if (v.kind === "narrator") expect(v.players.every((p) => p.role)).toBe(true);
  });
  it("roles are revealed to everyone only after the game ends", () => {
    const ended = act(s, "p0", "end", undefined)!;
    expect(hostView(ended).players.every((p) => p.role)).toBe(true);
  });
});

describe("narrator actions and win check", () => {
  const s = deal(7, { ...zero, mafia: 2 }, 3);
  it("only the narrator can act", () => {
    expect(act(s, "p1", "setPhase", { phase: "day" })).toBeNull();
    expect(act(s, "p0", "setPhase", { phase: "day" })?.phase).toBe("day");
  });
  it("night after day starts a new round", () => {
    const day = act(s, "p0", "setPhase", { phase: "day" })!;
    expect(act(day, "p0", "setPhase", { phase: "night" })?.round).toBe(2);
  });
  it("citizens win when every Mafia-team member is dead; Mafia wins at parity", () => {
    const mafia = s.players.filter((p) => MAFIA_TEAM.has(s.roles[p.id])).map((p) => p.id);
    const citizens = s.players.filter((p) => !MAFIA_TEAM.has(s.roles[p.id])).map((p) => p.id);
    let dead = s;
    for (const id of mafia) dead = act(dead, "p0", "toggleAlive", { playerId: id })!;
    expect(winner(dead)).toBe("citizens");
    let parity = s;
    for (const id of citizens.slice(0, citizens.length - 2)) parity = act(parity, "p0", "toggleAlive", { playerId: id })!;
    expect(winner(parity)).toBe("mafia");
    expect(winner(s)).toBeNull();
  });
});
