import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act as actImpl, hostView, parseConfig, playerView, scoreOf, setup as setupImpl, type AuctionState } from "./index";
// Local wrappers (ARCH-018): the tests keep their positional calls; the package takes one object.
type SetupArgs = Parameters<typeof setupImpl>[0];
const setup = (players: SetupArgs["players"], config: SetupArgs["config"], rng: SetupArgs["rng"], now: SetupArgs["now"]) => setupImpl({ players, config, rng, now });
type ActArgs = Parameters<typeof actImpl>[0];
const act = (state: ActArgs["state"], actor: ActArgs["actorId"], isHost: ActArgs["isHost"], action: ActArgs["action"], payload: ActArgs["payload"], ctx: Omit<ActArgs, "state" | "actorId" | "isHost" | "action" | "payload">) => actImpl({ state, actorId: actor, isHost, action, payload, ...ctx });

const PLAYERS = [1, 2, 3].map((i) => ({ id: `p${i}`, name: `P${i}` }));
const start = (rounds = 2, coins = 100): AuctionState => {
  const r = setup(PLAYERS, parseConfig({ rounds, coins, bidSeconds: 20 }), createRng(7), 0);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};
const go = (s: AuctionState, actor: string, action: string, payload: unknown = {}, now = 0, isHost = false) => {
  const n = act(s, actor, isHost, action, payload, { now });
  if (!n) throw new Error(`${actor} ${action} refused`);
  return n;
};

describe("auction", () => {
  it("reads settings with the design defaults (6 rounds, 100 coins, 20 s)", () => {
    expect(parseConfig({})).toEqual({ rounds: 6, coins: 100, bidSeconds: 20 });
    expect(parseConfig({ rounds: 99, coins: 1, bidSeconds: 1 })).toEqual({ rounds: 12, coins: 20, bidSeconds: 10 });
  });

  it("needs at least two players", () => {
    expect(setup(PLAYERS.slice(0, 1), parseConfig({}), createRng(1), 0).ok).toBe(false);
  });

  it("each bid must beat the top bid and fit the bidder's coins", () => {
    let s = start(1, 50);
    s = go(s, "p1", "bid", { amount: 10 });
    expect(act(s, "p2", false, "bid", { amount: 10 }, { now: 0 })).toBeNull();   // not higher
    expect(act(s, "p2", false, "bid", { amount: 60 }, { now: 0 })).toBeNull();   // more than their coins
    expect(act(s, "p1", false, "bid", { amount: 20 }, { now: 0 })).toBeNull();   // already the top bid
    s = go(s, "p2", "bid", { amount: 25 });
    expect(s.topBid).toEqual({ playerId: "p2", amount: 25 });
  });

  it("when time is up the top bidder pays and wins the card", () => {
    let s = start(1, 100);
    s = go(s, "p1", "bid", { amount: 30 });
    expect(act(s, "tv", true, "close", {}, { now: 5000 })).toBeNull();          // time not up yet
    s = go(s, "tv", "close", {}, s.endsAt, true);
    expect(s.stage).toBe("sold");
    expect(s.coins.p1).toBe(70);
    expect(s.won.p1).toHaveLength(1);
    expect(scoreOf(s, "p1")).toBe(s.won.p1[0].value);
  });

  it("closes early once everyone else has withdrawn, and an unsold card goes to nobody", () => {
    let s = start(2);
    s = go(s, "p1", "bid", { amount: 5 });
    s = go(s, "p2", "withdraw");
    s = go(s, "p3", "withdraw");
    expect(s.stage).toBe("sold");
    s = go(s, "tv", "next", {}, 1000, true);
    s = go(s, "p1", "withdraw");
    s = go(s, "p2", "withdraw");
    s = go(s, "p3", "withdraw");
    expect(s.stage).toBe("sold");
    expect(s.last).toEqual({ winnerId: null, amount: 0 });
    s = go(s, "tv", "next", {}, 2000, true);
    expect(s.stage).toBe("done");
  });

  it("unspent coins count for nothing: the score is the value of the cards won", () => {
    let s = start(1, 100);
    s = go(s, "p1", "bid", { amount: 1 });
    s = go(s, "tv", "close", {}, s.endsAt, true);
    s = go(s, "tv", "next", {}, s.endsAt, true);
    const final = hostView(s).final!;
    expect(final.find((x) => x.id === "p2")!.score).toBe(0);
    expect(final.find((x) => x.id === "p1")!.score).toBe(s.won.p1[0].value);
  });

  it("keeps card values hidden: never on the TV during play, only on the winner's phone, and all at the end", () => {
    let s = start(2, 100);
    const hasValue = (v: unknown) => JSON.stringify(v).includes('"value"');
    expect(hasValue(hostView(s))).toBe(false);
    for (const p of PLAYERS) expect(hasValue(playerView(s, p.id))).toBe(false);
    s = go(s, "p1", "bid", { amount: 10 });
    s = go(s, "tv", "close", {}, s.endsAt, true);
    expect(hasValue(hostView(s))).toBe(false);
    expect(hasValue(playerView(s, "p1"))).toBe(true);
    expect(hasValue(playerView(s, "p2"))).toBe(false);
    s = go(s, "tv", "end", {}, 0, true);
    expect(hasValue(hostView(s))).toBe(true);
  });

  it("tells a bidder they were outbid", () => {
    let s = start(1);
    s = go(s, "p1", "bid", { amount: 10 });
    s = go(s, "p2", "bid", { amount: 15 });
    expect((playerView(s, "p1") as { me: { outbid: boolean } }).me.outbid).toBe(true);
    expect((playerView(s, "p2") as { me: { isTop: boolean } }).me.isTop).toBe(true);
  });
});
