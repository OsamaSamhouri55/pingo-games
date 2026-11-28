import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act, CENTER, hostView, playerView, setup, type LettersState } from "./index";
import { DICTIONARY } from "./dictionary";

const ctx = { dictionary: DICTIONARY };
const players = [{ id: "a", name: "A" }, { id: "b", name: "B" }];
function start(): LettersState {
  const r = setup(players, createRng(11));
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
// Puts the given letters into the rack of the player whose turn it is, so a test word can be played.
function withRack(s: LettersState, letters: string[]): LettersState {
  const id = s.players[s.turn].id;
  return { ...s, racks: { ...s.racks, [id]: [...letters, ...s.racks[id].slice(letters.length)].slice(0, 7) } };
}
const place = (letters: string[], row: number, col: number, horizontal = true) =>
  letters.map((ch, i) => ({ row: horizontal ? row : row + i, col: horizontal ? col + i : col, ch }));

describe("setup", () => {
  it("deals seven tiles to each player and starts with an empty board", () => {
    const s = start();
    expect(s.racks.a).toHaveLength(7);
    expect(s.racks.b).toHaveLength(7);
    expect(s.board.flat().every((c) => c === null)).toBe(true);
  });
  it("refuses a game with fewer than two players", () => {
    expect(setup([{ id: "a", name: "A" }], createRng(1))).toEqual({ ok: false, error: "too_few_players" });
  });
});

describe("playing words", () => {
  it("the first word must cover the centre square", () => {
    let s = withRack(start(), ["ب", "ي", "ت"]);
    expect(act(s, "a", "play", { placements: place(["ب", "ي", "ت"], 0, 0) }, ctx)).toBeNull();
    s = act(s, "a", "play", { placements: place(["ب", "ي", "ت"], CENTER, 5) }, ctx)!;
    expect(s.board[CENTER][7]).toBe("ت");
  });
  it("a word that is not in the dictionary is refused", () => {
    const s = withRack(start(), ["ب", "ي", "ت"]);
    expect(act(s, "a", "play", { placements: place(["ب", "ي", "ت"], CENTER, 5).map((x) => ({ ...x, ch: x.ch })) }, ctx)).not.toBeNull();
    expect(act(withRack(start(), ["ز", "ز", "ز"]), "a", "play", { placements: place(["ز", "ز", "ز"], CENTER, 5) }, ctx)).toBeNull();
  });
  it("letters must come from the player's rack", () => {
    const s = withRack(start(), ["ب", "ي", "ت"]);
    expect(act(s, "a", "play", { placements: place(["ش", "ي", "ت"], CENTER, 5) }, ctx)).toBeNull();
  });
  it("tiles must be in one line", () => {
    const s = withRack(start(), ["ب", "ي", "ت"]);
    const bad = [{ row: CENTER, col: 5, ch: "ب" }, { row: CENTER + 1, col: 6, ch: "ي" }];
    expect(act(s, "a", "play", { placements: bad }, ctx)).toBeNull();
  });
  it("only the player on turn may play, and the turn passes", () => {
    const s = withRack(start(), ["ب", "ي", "ت"]);
    expect(act(s, "b", "play", { placements: place(["ب", "ي", "ت"], CENTER, 5) }, ctx)).toBeNull();
    const after = act(s, "a", "play", { placements: place(["ب", "ي", "ت"], CENTER, 5) }, ctx)!;
    expect(after.turn).toBe(1);
  });
  it("scores the letters, doubled on the centre first word, and refills the rack", () => {
    const s = withRack(start(), ["ب", "ي", "ت"]);
    const after = act(s, "a", "play", { placements: place(["ب", "ي", "ت"], CENTER, 5) }, ctx)!;
    // ب 2 + ي 1 + ت 2 = 5, doubled on the centre square = 10
    expect(after.scores.a).toBe(10);
    expect(after.racks.a).toHaveLength(7);
  });
});

describe("passing and the end", () => {
  it("passing moves the turn; everyone passing twice ends the game", () => {
    let s = start();
    for (let i = 0; i < 4; i++) s = act(s, s.players[s.turn].id, "pass", undefined, ctx)!;
    expect(s.done).toBe(true);
  });
});

describe("hidden information (leak test)", () => {
  it("never sends another player's rack or the bag", () => {
    const s = start();
    const tv = hostView(s);
    const tvJson = JSON.stringify(tv);
    expect(tvJson).not.toContain('"racks"');
    expect(tvJson).not.toContain('"bag"');
    expect(tvJson).not.toContain('"rack"');
    for (const p of players) {
      const v = playerView(s, p.id) as { me: { rack: string[] } };
      const json = JSON.stringify(v);
      expect(json).not.toContain('"racks"');
      expect(json).not.toContain('"bag"');
      expect(v.me.rack).toEqual(s.racks[p.id]);
      // only one rack in the whole view: the viewer's own
      expect(json.split('"rack"').length - 1).toBe(1);
    }
  });
});

describe("settings (design: setups, Letters)", () => {
  it("reads turn time and the dictionary switch, with the design defaults", async () => {
    const { parseConfig } = await import("./index");
    expect(parseConfig({})).toEqual({ turnSeconds: 90, dictionary: true });
    expect(parseConfig({ turnSeconds: 5, dictionary: false })).toEqual({ turnSeconds: 30, dictionary: false });
  });
  it("takes 2 to 4 players", () => {
    const five = [1, 2, 3, 4, 5].map((i) => ({ id: `p${i}`, name: `P${i}` }));
    expect(setup(five.slice(0, 4), createRng(1)).ok).toBe(true);
    const r = setup(five, createRng(1));
    expect(r.ok ? "" : r.error).toBe("too_many_players");
  });
  it("a timeout from the big screen passes the turn, but only after the time has run out", () => {
    const r = setup(players, createRng(11), { turnSeconds: 60, dictionary: true }, 1000);
    if (!r.ok) throw new Error(r.error);
    const s = r.state;
    expect(act(s, "tv", "timeout", {}, { ...ctx, now: 1000 + 30_000, isHost: true })).toBeNull();
    expect(act(s, "tv", "timeout", {}, { ...ctx, now: 1000 + 60_000, isHost: false })).toBeNull();
    const after = act(s, "tv", "timeout", {}, { ...ctx, now: 1000 + 60_000, isHost: true })!;
    expect(after.turn).toBe(1);
    expect(after.endsAt).toBe(1000 + 60_000 + 60_000);
  });
  it("with the dictionary off, any word of two or more letters is accepted", () => {
    const r = setup(players, createRng(11), { turnSeconds: 90, dictionary: false });
    if (!r.ok) throw new Error(r.error);
    const s = r.state;
    const [a, b] = s.racks.a;
    const played = act(s, "a", "play", { placements: [{ row: CENTER, col: CENTER, ch: a }, { row: CENTER, col: CENTER + 1, ch: b }] }, ctx);
    expect(played).not.toBeNull();
  });
});
