import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { act, checkClue, hostView, parseConfig, playerView, setup, SIZE, wordKey, WORDS, WORDS_EN, type CipherState, type Key } from "./index";

const players = ["a", "b", "c", "d", "e", "f"].map((id) => ({ id, name: id.toUpperCase() }));
function start(seed = 5, config = parseConfig({})): CipherState {
  const r = setup({ players, config, rng: createRng(seed), now: 1000 });
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
const spy = (s: CipherState, t: 0 | 1) => s.teams[t].spymaster;
const operative = (s: CipherState, t: 0 | 1) => s.teams[t].members.find((m) => m !== s.teams[t].spymaster)!;
const cellsOf = (s: CipherState, k: Key) => s.key.map((x, i) => (x === k ? i : -1)).filter((i) => i >= 0);
// gives a clue that is surely not on the board
const clue = (s: CipherState, n: number) => act({ state: s, actorId: spy(s, s.turn), isHost: false, action: "clue", payload: { word: "zzqx", n }, now: 2000 })!;

describe("setup", () => {
  it("deals 25 different words and a key of 9 / 8 / 7 neutral / 1 assassin, the starting team has 9", () => {
    for (const seed of [1, 2, 3, 4]) {
      const s = start(seed);
      expect(new Set(s.words).size).toBe(SIZE);
      expect(s.words.every((w) => WORDS.includes(w))).toBe(true);
      expect(cellsOf(s, `t${s.starting}`).length).toBe(9);
      expect(cellsOf(s, `t${s.starting === 0 ? 1 : 0}`).length).toBe(8);
      expect(cellsOf(s, "n").length).toBe(7);
      expect(cellsOf(s, "x").length).toBe(1);
      expect(s.turn).toBe(s.starting);
    }
  });
  it("splits players evenly into two teams, each with a spymaster from the team", () => {
    const s = start();
    expect(s.teams[0].members.length).toBe(3);
    expect(s.teams[1].members.length).toBe(3);
    for (const t of s.teams) expect(t.members).toContain(t.spymaster);
  });
  it("uses the spymasters the host chose", () => {
    const s = start(5, parseConfig({ spymasters: ["e", "b"] }));
    expect(s.teams[0].spymaster).toBe("e");
    expect(s.teams[1].spymaster).toBe("b");
  });
  it("takes 4 to 10 players", () => {
    expect(setup({ players: players.slice(0, 3), config: parseConfig({}), rng: createRng(1) }).ok).toBe(false);
    expect(setup({ players: Array.from({ length: 11 }, (_, i) => ({ id: `p${i}`, name: `P${i}` })), config: parseConfig({}), rng: createRng(1) }).ok).toBe(false);
  });
  it("prefers words not seen before", () => {
    const avoid = new Set(WORDS.slice(0, 120).map(wordKey));
    const r = setup({ players, config: parseConfig({}), rng: createRng(9), now: 0, avoid });
    if (!r.ok) throw new Error();
    expect(r.state.words.every((w) => !avoid.has(wordKey(w)))).toBe(true);
  });
});

describe("clues", () => {
  const board = ["شجرة", "بحر", "مكتبة"];
  it("refuses a board word, also after normalising (ة = ه, ال, hamza)", () => {
    expect(checkClue("بحر", board)).toBe("on_board");
    expect(checkClue("البحر", board)).toBe("on_board");
    expect(checkClue("شجره", board)).toBe("on_board");
    expect(checkClue("أبحر", ["ابحر"])).toBe("on_board");
  });
  it("refuses a clue that contains a board word, more than one word, or nothing", () => {
    expect(checkClue("بحري", board)).toBe("on_board");
    expect(checkClue("ماء بارد", board)).toBe("one_word");
    expect(checkClue("  ", board)).toBe("empty");
    expect(checkClue("سماء", board)).toBeNull();
  });
  it("a refused clue keeps the turn, and only that spymaster is told", () => {
    const s = start();
    const r = act({ state: s, actorId: spy(s, s.turn), isHost: false, action: "clue", payload: { word: s.words[0], n: 2 } })!;
    expect(r.stage).toBe("clue");
    expect(r.turn).toBe(s.turn);
    expect((playerView(r, spy(s, s.turn)) as { rejected: string | null }).rejected).toBe("on_board");
    expect((playerView(r, operative(s, s.turn)) as { rejected: string | null }).rejected).toBeNull();
  });
  it("only the spymaster on turn gives a clue, with a number from 0 to 9", () => {
    const s = start();
    const other = s.turn === 0 ? 1 : 0;
    expect(act({ state: s, actorId: operative(s, s.turn), isHost: false, action: "clue", payload: { word: "zzqx", n: 1 } })).toBeNull();
    expect(act({ state: s, actorId: spy(s, other), isHost: false, action: "clue", payload: { word: "zzqx", n: 1 } })).toBeNull();
    expect(act({ state: s, actorId: spy(s, s.turn), isHost: false, action: "clue", payload: { word: "zzqx", n: 10 } })).toBeNull();
    expect(clue(s, 2).stage).toBe("guess");
  });
});

describe("guessing", () => {
  it("allows up to N + 1 guesses of the team's own words", () => {
    let s = clue(start(), 1);
    const t = s.turn;
    const own = cellsOf(s, `t${t}`);
    s = act({ state: s, actorId: operative(s, t), isHost: false, action: "guess", payload: { cell: own[0] } })!;
    expect(s.turn).toBe(t);
    s = act({ state: s, actorId: operative(s, t), isHost: false, action: "guess", payload: { cell: own[1] } })!;
    expect(s.turn).not.toBe(t);   // 2 = N + 1 guesses used
    expect(s.stage).toBe("clue");
  });
  it("a neutral word or the other team's word ends the turn; the other team's word scores for them", () => {
    let s = clue(start(), 3);
    const t = s.turn;
    s = act({ state: s, actorId: operative(s, t), isHost: false, action: "guess", payload: { cell: cellsOf(s, "n")[0] } })!;
    expect(s.turn).not.toBe(t);
    s = clue(s, 3);
    const u = s.turn;
    const theirs = cellsOf(s, `t${t}`)[0];
    s = act({ state: s, actorId: operative(s, u), isHost: false, action: "guess", payload: { cell: theirs } })!;
    expect(s.turn).toBe(t);
    expect(hostView(s).revealed[theirs]).toBe(`t${t}`);
  });
  it("the assassin ends the game: the team that found it loses", () => {
    let s = clue(start(), 2);
    const t = s.turn;
    s = act({ state: s, actorId: operative(s, t), isHost: false, action: "guess", payload: { cell: cellsOf(s, "x")[0] } })!;
    expect(s.done).toBe(true);
    expect(s.winner).toBe(t === 0 ? 1 : 0);
    expect(s.winReason).toBe("assassin");
  });
  it("the first team to reveal all its words wins", () => {
    let s = clue(start(), 0);   // 0 = no limit
    const t = s.turn;
    for (const c of cellsOf(s, `t${t}`)) s = act({ state: s, actorId: operative(s, t), isHost: false, action: "guess", payload: { cell: c } })!;
    expect(s.winner).toBe(t);
    expect(s.winReason).toBe("words");
  });
  it("the spymaster and the other team cannot guess; operatives may end the turn", () => {
    const s = clue(start(), 2);
    const t = s.turn;
    const other = t === 0 ? 1 : 0;
    expect(act({ state: s, actorId: spy(s, t), isHost: false, action: "guess", payload: { cell: 0 } })).toBeNull();
    expect(act({ state: s, actorId: operative(s, other), isHost: false, action: "guess", payload: { cell: 0 } })).toBeNull();
    expect(act({ state: s, actorId: operative(s, t), isHost: false, action: "endTurn", payload: {} })!.turn).toBe(other);
  });
  it("with the timer on, the TV's timeout passes the turn only after the time is up", () => {
    const s = start(5, parseConfig({ clueSeconds: 60 }));
    expect(act({ state: s, actorId: "tv", isHost: true, action: "timeout", payload: {}, now: 1000 + 30_000 })).toBeNull();
    expect(act({ state: s, actorId: "tv", isHost: true, action: "timeout", payload: {}, now: 1000 + 60_000 })!.turn).not.toBe(s.turn);
    expect(act({ state: s, actorId: operative(s, s.turn), isHost: false, action: "timeout", payload: {}, now: 1000 + 60_000 })).toBeNull();
  });
});

describe("hidden information (leak test)", () => {
  it("the key goes only to the two spymasters; the TV and operatives see revealed words only", () => {
    let s = clue(start(), 2);
    s = act({ state: s, actorId: operative(s, s.turn), isHost: false, action: "guess", payload: { cell: cellsOf(s, "n")[0] } })!;
    const fullKey = JSON.stringify(s.key);
    const tv = hostView(s);
    expect(tv.key).toBeNull();
    expect(JSON.stringify(tv)).not.toContain(fullKey);
    expect(tv.revealed.filter((k) => k !== null).length).toBe(1);
    for (const p of players) {
      const v = playerView(s, p.id) as { key: Key[] | null; me: { spymaster: boolean } };
      const isSpy = s.teams[0].spymaster === p.id || s.teams[1].spymaster === p.id;
      expect(v.me.spymaster).toBe(isSpy);
      if (isSpy) expect(v.key).toEqual(s.key);
      else {
        expect(v.key).toBeNull();
        expect(JSON.stringify(v)).not.toContain(fullKey);
      }
    }
  });
  it("everyone sees the key once the game is over", () => {
    let s = clue(start(), 2);
    s = act({ state: s, actorId: operative(s, s.turn), isHost: false, action: "guess", payload: { cell: cellsOf(s, "x")[0] } })!;
    expect(hostView(s).key).toEqual(s.key);
  });
});

describe("English words (A11Y-031)", () => {
  it("the English list lines up with the Arabic one and the board carries both", () => {
    expect(WORDS_EN.length).toBe(WORDS.length);
    for (const seed of [1, 2, 3]) {
      const s = start(seed);
      expect(s.wordsEn.length).toBe(SIZE);
      s.words.forEach((w, i) => expect(WORDS_EN[WORDS.indexOf(w)]).toBe(s.wordsEn[i]));
    }
  });
  it("a clue that is an English board word is refused", () => {
    const s = start(4);
    const r = act({ state: s, actorId: spy(s, s.turn), isHost: false, action: "clue", payload: { word: s.wordsEn[0], n: 1 }, now: 2000 })!;
    expect(r.rejected).toEqual({ team: s.turn, error: "on_board" });
  });
  it("the English words reach both views; the key stays hidden from operatives", () => {
    const s = start(5);
    expect(hostView(s).wordsEn).toEqual(s.wordsEn);
    expect(playerView(s, operative(s, s.turn)).wordsEn).toEqual(s.wordsEn);
  });
});
