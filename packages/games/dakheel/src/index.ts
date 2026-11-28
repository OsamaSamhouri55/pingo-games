import { unseenFirst, type Rng } from "@pingo/engine";
import { CATEGORIES, type Category, type Word } from "./categories";

export { CATEGORIES };
export type { Category, Word };

// Al-Dakheel (PLAN 5.2, word variant): the host picks a category on the TV; everyone except the
// spy gets the same secret word from it. The spy only learns that they are the spy (no list).

export interface DakheelPlayer { id: string; name: string }

export interface DakheelState {
  players: DakheelPlayer[];
  categoryId: string;
  itemIndex: number;
  spyIds: string[];
  firstAskerId: string;
  endsAt: number;
  revealed: boolean;
}

// Discussion time: `seconds` (design: setups, Al-Dakheel; default 120). `minutes` is still read for older callers.
export interface DakheelConfig { categoryId?: string; spies?: number; seconds?: number; minutes?: number }

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 20;

// Key used to remember a word as seen.
export const itemKey = (w: Word) => "dakheel:" + w.en;
// The key of the word this saved round used (null if the category is unknown).
export const usedItemKey = (s: DakheelState): string | null => {
  const c = CATEGORIES.find((x) => x.id === s.categoryId);
  return c && c.items[s.itemIndex] ? itemKey(c.items[s.itemIndex]) : null;
};

export type SetupResult = { ok: true; state: DakheelState } | { ok: false; error: "too_few_players" | "too_many_players" | "bad_category" };

export function setup(players: DakheelPlayer[], config: DakheelConfig, rng: Rng, now: number, avoid: ReadonlySet<string> = new Set()): SetupResult {
  if (players.length < MIN_PLAYERS) return { ok: false, error: "too_few_players" };
  if (players.length > MAX_PLAYERS) return { ok: false, error: "too_many_players" };
  const category = CATEGORIES.find((c) => c.id === (config.categoryId ?? CATEGORIES[0].id));
  if (!category) return { ok: false, error: "bad_category" };
  // Host picks the number of spies; at least 2 players must share the word.
  const spies = Math.min(Math.max(1, Math.floor(config.spies ?? 1)), players.length - 2);
  const seconds = config.seconds !== undefined ? Math.min(900, Math.max(60, config.seconds)) : config.minutes !== undefined ? Math.min(15, Math.max(3, config.minutes)) * 60 : 120;
  const itemIndex = unseenFirst(category.items.map((_, i) => i), (i) => itemKey(category.items[i]), avoid, rng)[0];
  const spyIds = rng.shuffle(players).slice(0, spies).map((p) => p.id);
  return {
    ok: true,
    state: {
      players, categoryId: category.id, itemIndex, spyIds,
      firstAskerId: players[rng.int(players.length)].id,
      endsAt: now + seconds * 1000,
      revealed: false,
    },
  };
}

// The host (the TV) reveals the spy and the word at the end of the round.
export function act(state: DakheelState, isHost: boolean, action: string): DakheelState | null {
  if (!isHost) return null;
  if (action === "reveal") return { ...state, revealed: true };
  return null;
}

type Name = { ar: string; en: string };
const category = (s: DakheelState) => CATEGORIES.find((c) => c.id === s.categoryId)!;
const names = (s: DakheelState, ids: string[]) => ids.map((id) => s.players.find((p) => p.id === id)?.name ?? "?");

export interface DakheelHostView {
  game: "dakheel"; kind: "table";
  category: Name; playerCount: number; spyCount: number;
  firstAsker: string; endsAt: number; revealed: boolean;
  spies?: string[]; word?: Word; // only after the reveal
}

export interface DakheelPlayerView {
  game: "dakheel"; kind: "player";
  spy: boolean;
  word?: Word;            // never sent to the spy before the reveal
  firstAsker: string; endsAt: number; revealed: boolean;
  spies?: string[];
}

export function hostView(s: DakheelState): DakheelHostView {
  const c = category(s);
  return {
    game: "dakheel", kind: "table",
    category: { ar: c.ar, en: c.en }, playerCount: s.players.length, spyCount: s.spyIds.length,
    firstAsker: names(s, [s.firstAskerId])[0], endsAt: s.endsAt, revealed: s.revealed,
    ...(s.revealed ? { spies: names(s, s.spyIds), word: c.items[s.itemIndex] } : {}),
  };
}

export function playerView(s: DakheelState, id: string): DakheelPlayerView | DakheelHostView {
  if (!s.players.some((p) => p.id === id)) return hostView(s);
  const spy = s.spyIds.includes(id);
  const base = { game: "dakheel" as const, kind: "player" as const, spy, firstAsker: names(s, [s.firstAskerId])[0], endsAt: s.endsAt, revealed: s.revealed };
  if (s.revealed) return { ...base, word: category(s).items[s.itemIndex], spies: names(s, s.spyIds) };
  return spy ? base : { ...base, word: category(s).items[s.itemIndex] };
}

export const maxSpies = (playerCount: number) => Math.max(1, playerCount - 2);
