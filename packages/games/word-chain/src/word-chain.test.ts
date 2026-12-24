import { describe, expect, it } from "vitest";
import { act as actImpl, endLetters, firstLetterOf, hostView, lastLetterOf, parseConfig, playerView, setup as setupImpl, startLetter, type WordChainState } from "./index";
// Local wrappers (ARCH-018): the tests keep their positional calls; the package takes one object.
type SetupArgs = Parameters<typeof setupImpl>[0];
const setup = (players: SetupArgs["players"], config?: SetupArgs["config"], now?: SetupArgs["now"]) => setupImpl({ players, config, now });
type ActArgs = Parameters<typeof actImpl>[0];
const act = (state: ActArgs["state"], actor: ActArgs["actorId"], isHost: ActArgs["isHost"], action: ActArgs["action"], payload: ActArgs["payload"], ctx: Omit<ActArgs, "state" | "actorId" | "isHost" | "action" | "payload">) => actImpl({ state, actorId: actor, isHost, action, payload, ...ctx });

const ctx = { now: 0 };
const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
function start(n = 3): WordChainState {
  const r = setup(players(n));
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
const go = (s: WordChainState, actor: string, isHost: boolean, action: string, payload?: unknown) => {
  // a timeout is only accepted once the turn's time has run out, so it is sent at the deadline
  const n = act(s, actor, isHost, action, payload, action === "timeout" ? { now: s.endsAt } : ctx);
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

describe("settings (design: setups, Word chain)", () => {
  it("reads lives, turn time and the loose rule safely, with the design defaults", () => {
    expect(parseConfig({})).toEqual({ lives: 3, turnSeconds: 12, loose: true });
    expect(parseConfig({ lives: 9, turnSeconds: 1, loose: false })).toEqual({ lives: 5, turnSeconds: 5, loose: false });
  });
  it("starts every player with the chosen lives and the turn clock running", () => {
    const r = setup(players(2), parseConfig({ lives: 2, turnSeconds: 20 }), 1000);
    if (!r.ok) throw new Error(r.error);
    expect(Object.values(r.state.lives)).toEqual([2, 2]);
    expect(r.state.endsAt).toBe(1000 + 20_000);
  });
  it("refuses a timeout before the turn's time has run out", () => {
    const s = start();
    expect(act(s, "tv", true, "timeout", {}, { now: s.endsAt - 5000 })).toBeNull();
  });
});

describe("loose last-letter rule (spec 5.10)", () => {
  it("lets ة be followed by ه or ت, and ى by ي", () => {
    expect(endLetters("مدرسة", true)).toEqual(["ه", "ت"]);
    expect(endLetters("مستشفى", true)).toEqual(["ي"]);
    expect(startLetter("يوم", true)).toBe("ي");
  });
  it("ignores hamza: a final ء does not count, and hamza seats count as their letter", () => {
    expect(endLetters("سماء", true)).toEqual(["ا"]);
    expect(startLetter("أرنب", true)).toBe("ا");
  });
  it("with the rule off, the letter as written must match", () => {
    expect(endLetters("مدرسة", false)).toEqual(["ة"]);
    expect(startLetter("أرنب", false)).toBe("أ");
  });
  it("accepts a word starting with ت after a word ending in ة, only with the loose rule", () => {
    const loose = setup(players(2), parseConfig({ loose: true }));
    const strict = setup(players(2), parseConfig({ loose: false }));
    if (!loose.ok || !strict.ok) throw new Error("setup");
    let a = go(loose.state, "p0", false, "word", { text: "مدرسة" });
    a = go(a, "p1", false, "word", { text: "تفاح" });
    expect(a.lives.p1).toBe(3);
    let b = go(strict.state, "p0", false, "word", { text: "مدرسة" });
    b = go(b, "p1", false, "word", { text: "تفاح" });
    expect(b.lives.p1).toBe(2);
  });
});
