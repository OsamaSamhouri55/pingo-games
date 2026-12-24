import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act as actImpl, eligibleChancellors, hostView, playerView, powerFor, setup as setupImpl, type SHState } from "./index";
// Local wrappers (ARCH-018): the tests keep their positional calls; the package takes one object.
type SetupArgs = Parameters<typeof setupImpl>[0];
const setup = (players: SetupArgs["players"], config: SetupArgs["config"], rng: SetupArgs["rng"]) => setupImpl({ players, config, rng });
type ActArgs = Parameters<typeof actImpl>[0];
const act = (state: ActArgs["state"], actor: ActArgs["actorId"], isHost: ActArgs["isHost"], action: ActArgs["action"], payload: ActArgs["payload"], ctx: Omit<ActArgs, "state" | "actorId" | "isHost" | "action" | "payload">) => actImpl({ state, actorId: actor, isHost, action, payload, ...ctx });

const ctx = { rng: createRng(9) };
const ids = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
function game(n: number, seed = 1): SHState {
  const r = setup(ids(n), { theme: "classic" }, createRng(seed));
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
const go = (s: SHState, actor: string, action: string, payload?: unknown, host = false) => {
  const n = act(s, actor, host, action, payload, ctx);
  if (!n) throw new Error(`${actor} ${action} refused in phase ${s.phase}`);
  return n;
};
const refused = (s: SHState, actor: string, action: string, payload?: unknown) => expect(act(s, actor, false, action, payload, ctx)).toBeNull();
const everyoneVotes = (s: SHState, ja: boolean) => { for (const p of s.players) if (s.alive[p.id]) s = go(s, p.id, "vote", { ja }); return s; };
// Runs one government: nominates the first eligible chancellor and everyone votes.
function government(s: SHState, ja: boolean) {
  const chancellor = eligibleChancellors(s)[0];
  s = go(s, s.president, "nominate", { target: chancellor });
  return everyoneVotes(s, ja);
}

describe("setup", () => {
  it("deals the official role counts for each player count", () => {
    const expected: Record<number, [number, number]> = { 5: [3, 1], 6: [4, 1], 7: [4, 2], 8: [5, 2], 9: [5, 3], 10: [6, 3] };
    for (const [n, [lib, fas]] of Object.entries(expected)) {
      const s = game(Number(n));
      const roles = Object.values(s.roles);
      expect(roles.filter((r) => r === "liberal")).toHaveLength(lib);
      expect(roles.filter((r) => r === "fascist")).toHaveLength(fas);
      expect(roles.filter((r) => r === "hitler")).toHaveLength(1);
    }
  });
  it("uses a 17-card deck: 6 Liberal and 11 Fascist policies", () => {
    const s = game(7);
    expect(s.deck.length + s.discard.length).toBe(17);
    expect(s.deck.filter((p) => p === "L")).toHaveLength(6);
  });
  it("refuses fewer than 5 or more than 10 players", () => {
    expect(setup(ids(4), { theme: "classic" }, createRng(1))).toEqual({ ok: false, error: "too_few_players" });
    expect(setup(ids(11), { theme: "classic" }, createRng(1))).toEqual({ ok: false, error: "too_many_players" });
  });
});

describe("presidential powers by player count", () => {
  it("5–6 players: peek at the 3rd, execute at the 4th and 5th", () => {
    expect([1, 2, 3, 4, 5, 6].map((n) => powerFor(5, n))).toEqual([null, null, "peek", "execute", "execute", null]);
  });
  it("7–8 players: investigate at the 2nd, special election at the 3rd, executions at 4 and 5", () => {
    expect([1, 2, 3, 4, 5].map((n) => powerFor(8, n))).toEqual([null, "investigate", "special", "execute", "execute"]);
  });
  it("9–10 players: investigate at the 1st and 2nd, special election at the 3rd, executions at 4 and 5", () => {
    expect([1, 2, 3, 4, 5].map((n) => powerFor(10, n))).toEqual(["investigate", "investigate", "special", "execute", "execute"]);
  });
});

describe("voting and governments", () => {
  it("a government passes with more than half the votes; a tie fails", () => {
    let s = game(5);
    s = government(s, true);
    expect(s.phase).toBe("president");
    let t = game(6);
    const c = eligibleChancellors(t)[0];
    t = go(t, t.president, "nominate", { target: c });
    t = go(t, "p0", "vote", { ja: true });
    t = go(t, "p1", "vote", { ja: true });
    t = go(t, "p2", "vote", { ja: true });
    t = go(t, "p3", "vote", { ja: false });
    t = go(t, "p4", "vote", { ja: false });
    t = go(t, "p5", "vote", { ja: false });
    expect(t.lastVote?.passed).toBe(false);
  });
  it("only the President can nominate, and only an eligible player", () => {
    const s = game(5);
    const other = s.players.find((p) => p.id !== s.president)!.id;
    refused(s, other, "nominate", { target: eligibleChancellors(s)[0] });
    refused(s, s.president, "nominate", { target: s.president });
  });
  it("term limits: the last Chancellor can't be nominated; with 6+ alive the last President can't either", () => {
    let s = game(7);
    s = government(s, true);
    const elected = s.lastElected;
    expect(elected.chancellor).not.toBeNull();
    // enact the policies so the next government can be formed
    s = go(s, s.president, "discard", { index: 0 });
    s = go(s, s.chancellor!, "enact", { index: 0 });
    expect(eligibleChancellors(s)).not.toContain(elected.chancellor);
    expect(eligibleChancellors(s)).not.toContain(elected.president);
  });
  it("three failed governments in a row enact the top policy and reset term limits (chaos)", () => {
    let s = game(7, 4);
    for (let i = 0; i < 3; i++) s = government(s, false);
    expect(s.lastEnacted?.chaos).toBe(true);
    expect(s.lastElected).toEqual({ president: null, chancellor: null });
    expect(s.tracker).toBe(0);
  });
});

describe("policies and powers", () => {
  it("the President sees three policies; the Chancellor sees two after the discard", () => {
    let s = government(game(5, 2), true);
    expect(playerView(s, s.president)).toMatchObject({ hand: expect.any(Array) });
    expect((playerView(s, s.president) as { hand: unknown[] }).hand).toHaveLength(3);
    s = go(s, s.president, "discard", { index: 0 });
    expect((playerView(s, s.chancellor!) as { hand: unknown[] }).hand).toHaveLength(2);
    // nobody else sees the hand
    const other = s.players.find((p) => p.id !== s.president && p.id !== s.chancellor)!.id;
    expect((playerView(s, other) as { hand: unknown }).hand).toBeNull();
  });
  it("the 3rd Fascist policy in a 5–6 player game lets the President peek at the next three", () => {
    let s = game(5, 3);
    s = { ...s, fascist: 2, deck: ["F", "L", "F", "L", "F", "F", "L", "F", "L", "L", "F", "F", "L", "F", "L", "F", "L"] };
    s = government(s, true);
    s = go(s, s.president, "discard", { index: 0 });
    s = go(s, s.chancellor!, "enact", { index: 1 });
    expect(s.phase).toBe("power");
    expect(s.power).toBe("peek");
    expect((playerView(s, s.president) as { peek: unknown[] }).peek).toHaveLength(3);
    s = go(s, s.president, "peekDone");
    expect(s.phase).toBe("nominate");
  });
  it("the 5th Fascist policy unlocks the veto; the President can refuse it and the Chancellor must enact", () => {
    let s = game(7, 5);
    s = { ...s, fascist: 5 };
    s = government(s, true);
    s = go(s, s.president, "discard", { index: 0 });
    s = go(s, s.chancellor!, "veto");
    s = go(s, s.president, "vetoAnswer", { accept: false });
    expect(s.phase).toBe("chancellor");
    s = go(s, s.chancellor!, "enact", { index: 0 });
    expect(s.fascist + s.liberal).toBe(6); // five already on the board, plus the one enacted now
  });
  it("investigation shows only the party, and only to the President", () => {
    let s = game(8, 6);
    s = { ...s, fascist: 1, phase: "power", power: "investigate" };
    const target = s.players.find((p) => p.id !== s.president)!.id;
    s = go(s, s.president, "investigate", { target });
    expect(s.investigations[s.players[s.presidentIdx === 0 ? 1 : 0].id] ?? []).toEqual([]);
    const inv = Object.values(s.investigations).flat();
    expect(inv).toHaveLength(1);
    expect(["liberal", "fascist"]).toContain(inv[0].party);
    expect(inv[0]).not.toHaveProperty("role");
  });
  it("a special election passes the Presidency and then continues the rotation", () => {
    let s = game(8, 7);
    s = { ...s, phase: "power", power: "special", fascist: 2 } as SHState;
    const original = s.president;
    const chosen = s.players.find((p) => p.id !== original)!.id;
    s = go(s, original, "special", { target: chosen });
    expect(s.president).toBe(chosen);
    const originalIdx = s.players.findIndex((p) => p.id === original);
    s = government(s, false); // a failed government: the rotation carries on from the original President
    expect(s.presidentIdx).toBe((originalIdx + 1) % s.players.length);
  });
});

describe("win conditions", () => {
  it("Liberals win with five Liberal policies", () => {
    const s = { ...game(5, 8), liberal: 4, deck: ["L", "L", "L", "L"], discard: [] } as SHState;
    let g = government(s, true);
    g = go(g, g.president, "discard", { index: 0 });
    g = go(g, g.chancellor!, "enact", { index: 0 });
    expect(g.winner).toEqual({ party: "liberal", reason: "policies" });
  });
  it("Fascists win with six Fascist policies", () => {
    let s = { ...game(5, 9), fascist: 5, deck: ["F", "F", "F", "F"], discard: [] } as SHState;
    s = government(s, true);
    s = go(s, s.president, "discard", { index: 0 });
    s = go(s, s.chancellor!, "enact", { index: 0 });
    expect(s.winner).toEqual({ party: "fascist", reason: "policies" });
  });
  it("Fascists win when Hitler is elected Chancellor after three Fascist policies", () => {
    let s = { ...game(7, 10), fascist: 3 } as SHState;
    const hitler = s.players.find((p) => s.roles[p.id] === "hitler")!.id;
    s = { ...s, lastElected: { president: null, chancellor: null } };
    const pres = s.players.find((p) => p.id !== hitler)!.id;
    s = { ...s, president: pres, presidentIdx: s.players.findIndex((p) => p.id === pres) };
    s = go(s, pres, "nominate", { target: hitler });
    s = everyoneVotes(s, true);
    expect(s.winner).toEqual({ party: "fascist", reason: "hitler_elected" });
  });
  it("Liberals win when Hitler is executed", () => {
    let s = game(5, 11);
    const hitler = s.players.find((p) => s.roles[p.id] === "hitler")!.id;
    s = { ...s, phase: "power", power: "execute", fascist: 4 };
    s = go(s, s.president, "execute", { target: hitler });
    expect(s.winner).toEqual({ party: "liberal", reason: "hitler_executed" });
  });
});

describe("hidden information", () => {
  it("roles are never on the TV until the game ends", () => {
    const s = game(7, 12);
    expect(JSON.stringify(hostView(s))).not.toMatch(/"role"/);
    const ended = act(s, "tv", true, "end", undefined, ctx)!;
    expect(hostView(ended).players.every((p) => p.role)).toBe(true);
  });
  it("Hitler knows the Fascists only in 5–6 player games", () => {
    const five = game(5, 13);
    const hit5 = five.players.find((p) => five.roles[p.id] === "hitler")!.id;
    expect((playerView(five, hit5) as { knows: unknown[] }).knows.length).toBeGreaterThan(0);
    const seven = game(7, 13);
    const hit7 = seven.players.find((p) => seven.roles[p.id] === "hitler")!.id;
    expect((playerView(seven, hit7) as { knows: unknown[] }).knows).toEqual([]);
  });
  it("a Liberal learns nothing about the others", () => {
    const s = game(7, 14);
    const lib = s.players.find((p) => s.roles[p.id] === "liberal")!.id;
    expect((playerView(s, lib) as { knows: unknown[] }).knows).toEqual([]);
  });
});

describe("settings (design: setups, Secret Hitler)", () => {
  it("keeps classic names, and reads the veto switch with veto on by default", async () => {
    const { parseConfig } = await import("./index");
    expect(parseConfig({})).toEqual({ theme: "classic", veto: true });
    expect(parseConfig({ veto: false, theme: "neutral" })).toEqual({ theme: "classic", veto: false });
  });
});
