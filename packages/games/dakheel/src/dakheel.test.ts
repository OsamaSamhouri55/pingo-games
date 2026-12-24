import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act, CATEGORIES, hostView, playerView, setup } from "./index";

const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Player ${i}` }));
function start(n: number, opts: { spies?: number; categoryId?: string } = {}, seed = 5) {
  const r = setup({ players: players(n), config: opts, rng: createRng(seed), now: 1_000 });
  if (!r.ok) throw new Error(r.error);
  return r.state;
}

describe("Al-Dakheel word lists", () => {
  it("has 4 categories with 50 unique bilingual items each", () => {
    expect(CATEGORIES.length).toBeGreaterThanOrEqual(4);
    for (const c of CATEGORIES) {
      expect(c.items).toHaveLength(50);
      expect(new Set(c.items.map((i) => i.ar)).size).toBe(50);
      expect(c.items.every((i) => i.ar && i.en)).toBe(true);
    }
  });
});

describe("Al-Dakheel rules", () => {
  it("one spy by default; the host can choose more, leaving at least 2 who share the word", () => {
    expect(start(6).spyIds).toHaveLength(1);
    expect(start(6, { spies: 2 }).spyIds).toHaveLength(2);
    expect(start(6, { spies: 3 }).spyIds).toHaveLength(3);
    expect(start(5, { spies: 9 }).spyIds).toHaveLength(3);
    expect(start(5, { spies: 0 }).spyIds).toHaveLength(1);
  });
  it("spies are picked at random", () => {
    const picked = new Set(Array.from({ length: 30 }, (_, seed) => start(6, {}, seed).spyIds[0]));
    expect(picked.size).toBeGreaterThan(3);
  });
  it("uses the category the host picked", () => {
    for (const c of CATEGORIES) expect(start(5, { categoryId: c.id }).categoryId).toBe(c.id);
    expect(setup({ players: players(5), config: { categoryId: "nope" }, rng: createRng(1), now: 0 })).toEqual({ ok: false, error: "bad_category" });
  });
  it("everyone except the spy gets the same word", () => {
    const s = start(7);
    const words = s.players.filter((p) => !s.spyIds.includes(p.id)).map((p) => JSON.stringify((playerView(s, p.id) as { word?: unknown }).word));
    expect(new Set(words).size).toBe(1);
    expect(words[0]).not.toBe(undefined);
  });
  it("the spy only learns they are the spy: no word, no list", () => {
    for (let seed = 1; seed < 40; seed++) {
      const s = start(6, { categoryId: "food" }, seed);
      const v = playerView(s, s.spyIds[0]);
      const word = CATEGORIES.find((c) => c.id === "food")!.items[s.itemIndex];
      expect(v.kind === "player" && v.spy).toBe(true);
      const json = JSON.stringify(v);
      expect(json).not.toContain(word.ar);
      expect(json).not.toContain(word.en);
      expect(json).not.toContain("items");
    }
  });
  it("the TV shows the category but neither spy nor word until the host reveals", () => {
    const s = start(5, { categoryId: "places" });
    const before = hostView(s);
    expect(before.category.en).toBe("Places");
    expect(before.spies).toBeUndefined();
    expect(before.word).toBeUndefined();
    expect(act({ state: s, actorId: "p1", isHost: false, action: "reveal" })).toBeNull();
    const after = hostView(act({ state: s, actorId: "tv", isHost: true, action: "reveal" })!);
    expect(after.spies).toHaveLength(1);
    expect(after.word).toEqual(CATEGORIES[0].items[s.itemIndex]);
  });
  it("rejects fewer than 3 players", () => {
    expect(setup({ players: players(2), config: {}, rng: createRng(1), now: 0 })).toEqual({ ok: false, error: "too_few_players" });
  });
});

describe("discussion time (design: setups, Al-Dakheel)", () => {
  const five = [1, 2, 3, 4, 5].map((i) => ({ id: `p${i}`, name: `P${i}` }));
  const endsAfter = (config: Parameters<typeof setup>[0]["config"]) => {
    const r = setup({ players: five, config, rng: createRng(3), now: 1000 });
    if (!r.ok) throw new Error(r.error);
    return r.state.endsAt - 1000;
  };
  it("defaults to 120 seconds and reads seconds within 60 to 900", () => {
    expect(endsAfter({})).toBe(120_000);
    expect(endsAfter({ seconds: 300 })).toBe(300_000);
    expect(endsAfter({ seconds: 10 })).toBe(60_000);
    expect(endsAfter({ seconds: 5000 })).toBe(900_000);
  });
  it("still reads minutes from older callers", () => {
    expect(endsAfter({ minutes: 5 })).toBe(300_000);
  });
});

describe("speaker and secret vote (design: dakheel)", () => {
  const five = [1, 2, 3, 4, 5].map((i) => ({ id: `p${i}`, name: `P${i}` }));
  const start = () => {
    const r = setup({ players: five, config: { categoryId: "food", spies: 1 }, rng: createRng(8), now: 0 });
    if (!r.ok) throw new Error(r.error);
    return r.state;
  };
  it("the host passes the turn to speak around the table", () => {
    let s = start();
    const first = hostView(s).speaker;
    s = act({ state: s, actorId: "tv", isHost: true, action: "nextSpeaker" })!;
    expect(hostView(s).speaker).not.toBe(first);
    expect(act({ state: s, actorId: "p1", isHost: false, action: "nextSpeaker" })).toBeNull();
  });
  it("catching the spy by majority means the citizens win", () => {
    let s = act({ state: start(), actorId: "tv", isHost: true, action: "startVote" })!;
    const spy = s.spyIds[0];
    for (const p of five) if (p.id !== spy) s = act({ state: s, actorId: p.id, isHost: false, action: "vote", payload: { target: spy } })!;
    s = act({ state: s, actorId: "tv", isHost: true, action: "reveal" })!;
    expect(s.accusedId).toBe(spy);
    expect(s.winner).toBe("citizens");
  });
  it("no majority, or the wrong player, means the spies win", () => {
    let s = act({ state: start(), actorId: "tv", isHost: true, action: "startVote" })!;
    const spy = s.spyIds[0];
    const citizens = five.filter((p) => p.id !== spy).map((p) => p.id);
    s = act({ state: s, actorId: citizens[0], isHost: false, action: "vote", payload: { target: citizens[1] } })!;
    s = act({ state: s, actorId: citizens[1], isHost: false, action: "vote", payload: { target: citizens[0] } })!;
    s = act({ state: s, actorId: "tv", isHost: true, action: "reveal" })!;
    expect(s.accusedId).toBeNull();
    expect(s.winner).toBe("spies");
  });
  it("a player cannot vote for themselves, and votes stay secret until the reveal", () => {
    let s = act({ state: start(), actorId: "tv", isHost: true, action: "startVote" })!;
    expect(act({ state: s, actorId: "p1", isHost: false, action: "vote", payload: { target: "p1" } })).toBeNull();
    s = act({ state: s, actorId: "p1", isHost: false, action: "vote", payload: { target: "p2" } })!;
    const tv = hostView(s);
    expect(tv.votedCount).toBe(1);
    expect(tv.counts).toBeUndefined();
    expect(JSON.stringify(playerView(s, "p3"))).not.toContain('"myVote":"p2"');
    expect((playerView(s, "p1") as { myVote: string }).myVote).toBe("p2");
  });
});

describe("ARCH-004: a socket that is not a seated player gets no hidden game data", () => {
  it("before the reveal, a non-player sees no spy count, vote status or word", () => {
    const s = start(5);
    const v = playerView(s, "ghost") as unknown as Record<string, unknown>;
    expect(v).not.toHaveProperty("spyCount");
    expect(v).not.toHaveProperty("word");
    expect(v).not.toHaveProperty("spies");
    expect(JSON.stringify(v)).not.toContain('"voted"');
  });
});
