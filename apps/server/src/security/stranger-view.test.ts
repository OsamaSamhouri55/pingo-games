// ARCH-004 (follow-up, 9 Dec 2026): for every game, text that only one seated player can see must not reach an id that is
// not seated. The Al-Dakheel playerView once returned the host view to non-players (PR 148); this checks every game without
// a per-game list of secrets: whatever p0's view holds that p1's view does not hold must be absent from a stranger's view.
import { describe, expect, it } from "vitest";
import { createRng } from "@pingo/engine";
import { PLAYABLE_CATEGORIES } from "@pingo/game-board-quiz";
import { REGISTRY, warmGame } from "../games";

type GameId = keyof typeof REGISTRY;

const STRANGER = "not-seated-anywhere";
const SIZES = [6, 5, 4, 3];

// Configs for the games whose setup needs more than the default. Others start with an empty config.
const CONFIG: Partial<Record<GameId, unknown>> = {
  mafia: { counts: { mafia: 2, sheikh: 1 }, narratorId: "p0" },
  mafiaApp: { mode: "app", counts: { mafia: 2, sheikh: 1 } },
  boardQuiz: { categories: PLAYABLE_CATEGORIES.slice(0, 6), names: ["أ", "ب"], answerSeconds: 30 },
};

type Adapter = {
  setup: (i: unknown) => { ok: true; game: unknown } | { ok: false; error: string };
  playerView: (g: unknown, p: string) => unknown;
};

// Every string of length 3 or more in a JSON value (short tokens such as seat ids and numbers are skipped).
function strings(value: unknown, out = new Set<string>()): Set<string> {
  if (typeof value === "string") { if (value.length >= 3) out.add(value); }
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => strings(v, out));
  return out;
}

// mafiaApp is never started directly: the mafia adapter starts it in app mode.
function startWith(id: GameId) {
  const adapter = (id === "mafiaApp" ? REGISTRY.mafia : REGISTRY[id]) as unknown as Adapter;
  let last = "";
  for (const n of SIZES) {
    const players = Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
    const r = adapter.setup({ players, config: CONFIG[id] ?? {}, rng: createRng(7), now: 0, seen: new Set() });
    if (r.ok) return r.game;
    last = r.error;
  }
  throw new Error(`${id} did not start with 3 to 6 players: ${last}`);
}

describe("text only one seated player sees is not visible to a stranger (ARCH-004)", () => {
  for (const id of Object.keys(REGISTRY) as GameId[]) {
    it(id, async () => {
      await warmGame(id);
      const adapter = REGISTRY[id] as unknown as Adapter;
      const game = startWith(id);
      const p0 = strings(adapter.playerView(game, "p0"));
      const p1 = strings(adapter.playerView(game, "p1"));
      const stranger = strings(adapter.playerView(game, STRANGER));
      const onlyP0 = [...p0].filter((s) => !p1.has(s));
      const leaked = onlyP0.filter((s) => stranger.has(s));
      expect(leaked).toEqual([]);
    });
  }
});
