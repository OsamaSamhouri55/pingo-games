// Characterization (ARCH-002, before the room moves to the registry): each startable game starts from a default
// config with five players, gives the id it should, shows a host view without throwing, and is not finished.
import { beforeAll, describe, expect, it } from "vitest";
import { START_GAME_IDS } from "@pingo/shared";
import { createRng } from "@pingo/engine";
import { PLAYABLE_CATEGORIES } from "@pingo/game-board-quiz";
import { REGISTRY, adapterFor, hostViewOf, isDoneGame, warmGame, type Game, type Player } from "./games";

const players: Player[] = ["p0", "p1", "p2", "p3", "p4"].map((id, i) => ({ id, name: `P${i}` }));
// Each game's minimum to start: the game's own rules need a narrator, six categories, or at most four players.
const START: Record<string, { players: Player[]; config: Record<string, unknown> }> = {
  mafia: { players, config: { narratorId: "p0", counts: { mafia: 1 } } },
  boardQuiz: { players, config: { categories: PLAYABLE_CATEGORIES.slice(0, 6) } },
  letters: { players: players.slice(0, 4), config: {} },
};

describe("seen-jeem bank loads on first use (PERF-008)", () => {
  it("refuses to run seen-jeem before warmGame has loaded its question bank", () => {
    // A fresh module state would throw; this guards the rule that the Room warms the game before any call.
    expect(() => REGISTRY.seenJeem.hostView({ id: "seenJeem", state: {} as never })).toThrow("seen-jeem not loaded");
  });
});

describe("game registry: every startable game (characterization)", () => {
  beforeAll(async () => {
    await warmGame("seenJeem");
  });
  for (const id of START_GAME_IDS) {
    it(`${id} starts from defaults, shows a host view, and is not finished`, () => {
      const adapter = REGISTRY[id];
      const start = START[id] ?? { players, config: {} };
      const r = adapter.setup({ players: start.players, config: start.config, rng: createRng(7), now: 0, seen: new Set() });
      if (!r.ok) throw new Error(`${id} did not start from defaults: ${r.error}`);
      expect(r.game.id).toBe(id === "mafia" ? "mafia" : id); // mafia with no mode is the human-narrated game
      expect(() => hostViewOf(r.game)).not.toThrow();
      expect(isDoneGame(r.game)).toBe(false);
      expect(adapterFor(r.game)).toBe(REGISTRY[r.game.id]);
    });
  }
  it("mafia in app mode starts the app-narrated game", () => {
    const r = REGISTRY.mafia.setup({ players, config: { mode: "app", narratorId: "", counts: { mafia: 1 } }, rng: createRng(7), now: 0, seen: new Set() });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.game.id).toBe("mafiaApp");
  });
});
