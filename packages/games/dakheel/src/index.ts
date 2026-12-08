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
  // Added with the vote (design: dakheel). Missing in rounds saved before it: talking, no votes.
  stage?: Stage;
  speaker?: number;                     // index of the player whose turn it is to speak
  votes?: Record<string, string>;       // voter → accused (secret until the reveal)
  accusedId?: string | null;            // who the vote eliminated (null: no majority)
  winner?: "citizens" | "spies" | null; // null when the host revealed without a vote
}
export type Stage = "talking" | "vote" | "revealed";

// Discussion time: `seconds` (design: setups, Al-Dakheel; default 120). `minutes` is still read for older callers.
export interface DakheelConfig { categoryId?: string; spies?: number; seconds?: number; minutes?: number }

const MIN_PLAYERS = 3;
const MAX_PLAYERS = 20;

// Key used to remember a word as seen.
const itemKey = (w: Word) => "dakheel:" + w.en;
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
// The vote: a player is eliminated only with more than half of the votes cast. If that player is a spy, the citizens win;
// otherwise (wrong person, a tie, or no majority) the spies win.
function tally(s: DakheelState): { accusedId: string | null; counts: Record<string, number> } {
  const counts: Record<string, number> = {};
  for (const target of Object.values(s.votes ?? {})) counts[target] = (counts[target] ?? 0) + 1;
  const cast = Object.values(s.votes ?? {}).length;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return { accusedId: top && top[1] * 2 > cast ? top[0] : null, counts };
}

export function act(state: DakheelState, actor: string, isHost: boolean, action: string, payload?: unknown): DakheelState | null {
  const s: DakheelState = JSON.parse(JSON.stringify(state));
  const stage: Stage = s.revealed ? "revealed" : s.stage ?? "talking";
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  switch (action) {
    case "nextSpeaker": // the host passes the turn to speak to the next player
      if (!isHost || stage !== "talking") return null;
      s.speaker = ((s.speaker ?? s.players.findIndex((x) => x.id === s.firstAskerId)) + 1) % s.players.length;
      return s;
    case "startVote": // the host opens the secret vote on the phones
      if (!isHost || stage !== "talking") return null;
      s.stage = "vote";
      s.votes = {};
      return s;
    case "vote": { // a player picks who they think the spy is (they can change it until the reveal)
      const target = p.target;
      if (stage !== "vote" || !s.players.some((x) => x.id === actor)) return null;
      if (typeof target !== "string" || target === actor || !s.players.some((x) => x.id === target)) return null;
      s.votes = { ...(s.votes ?? {}), [actor]: target };
      return s;
    }
    case "reveal": // the host shows the spies and the word; after a vote, also who was eliminated and who won
      if (!isHost || stage === "revealed") return null;
      if (stage === "vote") {
        const { accusedId } = tally(s);
        s.accusedId = accusedId;
        s.winner = accusedId && s.spyIds.includes(accusedId) ? "citizens" : "spies";
      } else {
        s.accusedId = null;
        s.winner = null;
      }
      s.revealed = true;
      s.stage = "revealed";
      return s;
  }
  return null;
}

type Name = { ar: string; en: string };
const category = (s: DakheelState) => CATEGORIES.find((c) => c.id === s.categoryId)!;
const names = (s: DakheelState, ids: string[]) => ids.map((id) => s.players.find((p) => p.id === id)?.name ?? "?");

export interface DakheelHostView {
  game: "dakheel"; kind: "table";
  category: Name; playerCount: number; spyCount: number;
  firstAsker: string; endsAt: number; revealed: boolean;
  stage: Stage;
  players: { id: string; name: string; voted: boolean }[];   // who has voted, never for whom
  speaker: string;                                           // the player whose turn it is to speak
  votedCount: number;
  spies?: string[]; word?: Word;                             // only after the reveal
  accused?: string | null; winner?: "citizens" | "spies" | null;
  counts?: { name: string; votes: number }[];                // the vote count, only after the reveal
}

export interface DakheelPlayerView {
  game: "dakheel"; kind: "player";
  me: string;             // this player's id
  spy: boolean;
  word?: Word;            // never sent to the spy before the reveal
  firstAsker: string; endsAt: number; revealed: boolean;
  stage: Stage;
  players: { id: string; name: string }[];
  speaker: string;
  myVote: string | null;
  spies?: string[];
  accused?: string | null; winner?: "citizens" | "spies" | null;
}

const stageOf = (s: DakheelState): Stage => (s.revealed ? "revealed" : s.stage ?? "talking");
const speakerOf = (s: DakheelState) => {
  const i = s.speaker ?? s.players.findIndex((x) => x.id === s.firstAskerId);
  return s.players[Math.max(0, i)]?.name ?? "";
};
const accusedName = (s: DakheelState) => (s.accusedId ? names(s, [s.accusedId])[0] : s.accusedId ?? null);

export function hostView(s: DakheelState): DakheelHostView {
  const c = category(s);
  const votes = s.votes ?? {};
  return {
    game: "dakheel", kind: "table",
    category: { ar: c.ar, en: c.en }, playerCount: s.players.length, spyCount: s.spyIds.length,
    firstAsker: names(s, [s.firstAskerId])[0], endsAt: s.endsAt, revealed: s.revealed,
    stage: stageOf(s),
    players: s.players.map((p) => ({ id: p.id, name: p.name, voted: p.id in votes })),
    speaker: speakerOf(s),
    votedCount: Object.keys(votes).length,
    ...(s.revealed ? {
      spies: names(s, s.spyIds), word: c.items[s.itemIndex], accused: accusedName(s), winner: s.winner ?? null,
      counts: Object.entries(tally(s).counts).map(([id, n]) => ({ name: names(s, [id])[0], votes: n })).sort((a, b) => b.votes - a.votes),
    } : {}),
  };
}

export function playerView(s: DakheelState, id: string): DakheelPlayerView | DakheelHostView {
  // ARCH-004: a socket that is not a seated player gets the public player view, never the host view (spy count, vote status).
  const seated = s.players.some((p) => p.id === id);
  const spy = seated && s.spyIds.includes(id);
  const base = {
    game: "dakheel" as const, kind: "player" as const, me: id, spy, firstAsker: names(s, [s.firstAskerId])[0], endsAt: s.endsAt, revealed: s.revealed,
    stage: stageOf(s), players: s.players.map((p) => ({ id: p.id, name: p.name })), speaker: speakerOf(s), myVote: s.votes?.[id] ?? null,
  };
  if (s.revealed) return { ...base, word: category(s).items[s.itemIndex], spies: names(s, s.spyIds), accused: accusedName(s), winner: s.winner ?? null };
  return spy || !seated ? base : { ...base, word: category(s).items[s.itemIndex] };
}

const maxSpies = (playerCount: number) => Math.max(1, playerCount - 2);
