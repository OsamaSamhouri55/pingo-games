import { describe, expect, it } from "vitest";
import { act, firstLetterOf, hostView, lastLetterOf, playerView, setup, type WordChainState } from "./index";

const ctx = { now: 0 };
const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
function start(n = 3): WordChainState {
  const r = setup(players(n));
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
const go = (s: WordChainState, actor: string, isHost: boolean, action: string, payload?: unknown) => {
  const n = act(s, actor, isHost, action, payload, ctx);
  if (!n) throw new Error(`${actor} ${action} refused`);
  return n;
};

describe("letters", () => {
  it("reads the first and last letters after normalising spelling", () => {
    expect(lastLetterOf("قلم")).toBe("م");
    expect(lastLetterOf("مدرسة")).toBe("ه");
    expect(firstLetterOf("أسد")).toBe("ا");
  });
});

describe("the chain", () => {
  it("a word that starts with the last letter is accepted, and the turn passes", () => {
    let s = go(start(), "p0", false, "word", { text: "قلم" });
    expect(s.history[0].ok).toBe(true);
    s = go(s, "p1", false, "word", { text: "مطر" });
    expect(s.history[1].ok).toBe(true);
    expect(s.turn).toBe(2); // three players: the turn moves on to the third player
  });
  it("only the player on turn may play", () => {
    const s = start();
    expect(act(s, "p1", false, "word", { text: "قلم" }, ctx)).toBeNull();
  });
  it("a word that starts with the wrong letter costs a life", () => {
    let s = go(start(), "p0", false, "word", { text: "قلم" });
    s = go(s, "p1", false, "word", { text: "بيت" });
    expect(s.history[1].ok).toBe(false);
    expect(s.lives["p1"]).toBe(2);
  });
  it("a repeated word costs a life", () => {
    let s = go(start(), "p0", false, "word", { text: "قلم" });
    s = go(s, "p1", false, "word", { text: "مطر" });
    s = go(s, "p2", false, "word", { text: "قلم" });
    expect(s.history[2].ok).toBe(false);
    expect(s.lives["p2"]).toBe(2);
  });
  it("a player with no lives left is out, and the last player standing wins", () => {
    let s = start(2);
    for (let i = 0; i < 5; i++) s = go(s, "tv", true, "timeout"); // p0 and p1 alternate; p0 runs out first
    expect(s.order).toEqual(["p1"]);
    expect(s.done).toBe(true);
    expect(s.winner).toBe("p1");
  });
  it("the host can call a timeout, which costs the player on turn a life", () => {
    const s = go(start(), "tv", true, "timeout");
    expect(s.lives["p0"]).toBe(2);
    expect(s.turn).toBe(1);
  });
  it("the TV shows lives and the current player but never the words' owners' secrets (there are none)", () => {
    const s = start();
    expect(JSON.stringify(hostView(s))).toContain("current");
  });
});

describe("hidden information (leak test)", () => {
  it("has nothing private: a phone sees the TV view plus only its own identity", () => {
    const s = start();
    const tv = hostView(s) as unknown as Record<string, unknown>;
    for (const p of s.players) {
      const v = playerView(s, p.id) as unknown as Record<string, unknown>;
      const extra = Object.keys(v).filter((k) => !(k in tv));
      expect(extra.every((k) => k === "me")).toBe(true);
    }
  });
});
