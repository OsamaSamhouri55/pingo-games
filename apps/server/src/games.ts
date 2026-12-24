import type { GameView } from "@pingo/shared";
// The game registry (ARCH-002). Each game is one adapter: how it starts, acts, shows views, ends and records the
// questions it used. The room looks a game up here instead of branching on the game id in several places.
//
// The registry is typed as a mapped type over GameId, so a game with no adapter is a compile error. Each adapter
// copies its game's existing config parsing and call arguments exactly; the game packages are unchanged.
import type { GameId } from "@pingo/shared";
import type { Rng } from "@pingo/engine";
import * as mafia from "@pingo/game-mafia";
import * as dakheel from "@pingo/game-dakheel";
import type * as sj from "@pingo/game-seen-jeem";
import * as fl from "@pingo/game-fill-the-list";
import * as sh from "@pingo/game-secret-hitler";
import * as bq from "@pingo/game-board-quiz";
import * as ch from "@pingo/game-charades";
import * as wai from "@pingo/game-who-am-i";
import * as dr from "@pingo/game-drawing";
import * as wc from "@pingo/game-word-chain";
import * as fr from "@pingo/game-five-right";
import * as sc from "@pingo/game-scale";
import * as oh from "@pingo/game-one-hint";
import * as au from "@pingo/game-auction";
import * as cp from "@pingo/game-cipher";
import * as lt from "@pingo/game-letters";

// PERF-008: the seen-jeem question bank costs about 20 ms of module work. It loads on first use in this isolate, before any
// setup, action or view that needs it. Room.loadGame and the start message call warmGame first.
let sjModule: typeof sj | null = null;
const sjm = (): typeof sj => {
  if (!sjModule) throw new Error("seen-jeem not loaded");
  return sjModule;
};
export async function warmGame(id: GameId | undefined): Promise<void> {
  if (id === "seenJeem" && !sjModule) sjModule = await import("@pingo/game-seen-jeem");
}

// A running game: its id and its state. mafia is the human-narrated Mafia; mafiaApp is the app-narrated one.
export type Game =
  | { id: "mafia"; state: mafia.MafiaState }
  | { id: "mafiaApp"; state: mafia.auto.AppState }
  | { id: "dakheel"; state: dakheel.DakheelState }
  | { id: "seenJeem"; state: sj.SJState }
  | { id: "fillList"; state: fl.FLState }
  | { id: "secretHitler"; state: sh.SHState }
  | { id: "boardQuiz"; state: bq.BQState }
  | { id: "charades"; state: ch.CharadesState }
  | { id: "whoAmI"; state: wai.WAIState }
  | { id: "drawing"; state: dr.DrawState }
  | { id: "wordChain"; state: wc.WordChainState }
  | { id: "fiveRight"; state: fr.FiveState }
  | { id: "scale"; state: sc.ScaleState }
  | { id: "oneHint"; state: oh.HintState }
  | { id: "auction"; state: au.AuctionState }
  | { id: "cipher"; state: cp.CipherState }
  | { id: "letters"; state: lt.LettersState };

// The Letters word check for a list given as text (the server fetches it; see room.ts).
export const letterWordsFrom = (text: string): { has(word: string): boolean } => lt.dictionaryOf(text);

export type GameOf<I extends GameId> = Extract<Game, { id: I }>;
export type Player = { id: string; name: string };
export type SetupResult = { ok: true; game: Game } | { ok: false; error: string };

export interface SetupInput {
  players: Player[];
  config: Record<string, unknown>;
  rng: Rng;
  now: number;
  // Questions and words this lobby's logged-in players have already seen. Only read when usesSeen is true.
  seen: Set<string>;
}
export interface ActInput {
  // The word list for games that check words (Letters). Other games ignore it.
  dictionary: { has(word: string): boolean };
  actorId: string;
  isHost: boolean;
  action: string;
  payload: unknown;
  now: number;
  rng: () => Rng;
}

export interface GameAdapter<I extends GameId> {
  // Does this game's setup use the seen set? If so the room loads it before the start (no D1 read otherwise).
  readonly usesSeen: boolean;
  // Data the Room loads before an action and passes in ActInput. Letters checks words against the full list.
  readonly needs?: "dictionary";
  setup(input: SetupInput): SetupResult;
  act(game: GameOf<I>, input: ActInput): GameOf<I> | null;
  playerView(game: GameOf<I>, playerId: string): unknown;
  hostView(game: GameOf<I>): unknown;
  isDone(game: GameOf<I>): boolean;
  // When the running round's timer ends, if the game has a timed round the server must end (ARCH-020). Null otherwise.
  deadline?(game: GameOf<I>): number | null;
  // Keys of the questions, words, cards, prompts, lists and items the game used (stored as seen per player).
  usedKeys(game: GameOf<I>): string[];
}

const fromResult = <I extends GameId>(id: I, r: { ok: true; state: unknown } | { ok: false; error: string }): SetupResult =>
  r.ok ? { ok: true, game: { id, state: r.state } as Game } : { ok: false, error: r.error };

// Config integer with a range and a default (the same clamp the room used before).
function int(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === "number" ? Math.floor(v) : Number.NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

const noKeys = () => [] as string[];

export const REGISTRY: { [I in GameId]: GameAdapter<I> } = {
  mafia: {
    usesSeen: false,
    setup({ players, config: c, rng }) {
      const counts = mafia.normaliseCounts(c.counts);
      if (c.mode === "app") {
        const r = mafia.auto.setup({ players, counts, rules: mafia.auto.parseRules(c.rules), rng });
        return r.ok ? { ok: true, game: { id: "mafiaApp", state: r.state } } : { ok: false, error: r.error };
      }
      const r = mafia.setup({ players, config: { counts, narratorId: String(c.narratorId ?? "") }, rng });
      return r.ok ? { ok: true, game: { id: "mafia", state: r.state } } : { ok: false, error: r.error };
    },
    act: (g, { actorId, action, payload }) => {
      const next = mafia.act({ state: g.state, actorId, action, payload });
      return next ? { id: "mafia", state: next } : null;
    },
    playerView: (g, id) => mafia.playerView(g.state, id),
    hostView: (g) => mafia.hostView(g.state),
    isDone: (g) => !!g.state.ended,
    usedKeys: noKeys,
  },
  mafiaApp: {
    usesSeen: false,
    // Started as "mafia" with mode "app"; never started directly.
    setup: () => ({ ok: false, error: "not_allowed" }),
    act: (g, { actorId, isHost, action, payload, now, rng }) => {
      const next = mafia.auto.act({ state: g.state, actorId, isHost, action, payload, now, rng: rng() });
      return next ? { id: "mafiaApp", state: next } : null;
    },
    playerView: (g, id) => mafia.auto.playerView(g.state, id),
    hostView: (g) => mafia.auto.hostView(g.state),
    isDone: (g) => g.state.phase === "ended",
    usedKeys: noKeys,
  },
  dakheel: {
    usesSeen: true,
    setup({ players, config: c, rng, now, seen }) {
      return fromResult("dakheel", dakheel.setup({ players, config: {
        categoryId: typeof c.categoryId === "string" ? c.categoryId : undefined,
        spies: int(c.spies, 1, 20, 1),
        seconds: int(c.seconds, 60, 900, 120),
      }, rng, now, avoid: seen }));
    },
    act: (g, { actorId, isHost, action, payload }) => {
      const next = dakheel.act({ state: g.state, actorId, isHost, action, payload });
      return next ? { id: "dakheel", state: next } : null;
    },
    playerView: (g, id) => dakheel.playerView(g.state, id),
    hostView: (g) => dakheel.hostView(g.state),
    isDone: (g) => !!g.state.revealed,
    usedKeys: (g) => { const k = dakheel.usedItemKey(g.state); return k ? [k] : []; },
  },
  seenJeem: {
    usesSeen: true,
    // No deadline: the answer timer is informational (owner decision, 8 Dec 2026), so the room sets no alarm for it.
    setup: ({ players, config, rng, now, seen }) => fromResult("seenJeem", sjm().setup({ players, config: sjm().parseConfig(config), rng, now, avoid: seen })),
    act: (g, { actorId, isHost, action, payload, now, rng }) => {
      const next = sjm().act({ state: g.state, actorId, isHost, action, payload, now, rng: rng() });
      return next ? { id: "seenJeem", state: next } : null;
    },
    playerView: (g, id) => sjm().playerView(g.state, id),
    hostView: (g) => sjm().hostView(g.state),
    isDone: (g) => g.state.round === "done",
    usedKeys: (g) => sjm().questionsUsed(g.state),
  },
  fillList: {
    usesSeen: true,
    setup: ({ players, config, rng, now, seen }) => fromResult("fillList", fl.setup({ players, config: fl.parseConfig(config), rng, now, avoid: seen })),
    act: (g, { actorId, isHost, action, payload, now, rng }) => {
      const next = fl.act({ state: g.state, actorId, isHost, action, payload, now, rng: rng() });
      return next ? { id: "fillList", state: next } : null;
    },
    playerView: (g, id) => fl.playerView(g.state, id),
    hostView: (g) => fl.hostView(g.state),
    isDone: (g) => g.state.stage === "done",
    deadline: (g) => (g.state.config.mode === "turns" ? g.state.endsAt || null : null),
    usedKeys: (g) => g.state.listIds.map(fl.listKey),
  },
  secretHitler: {
    usesSeen: false,
    setup: ({ players, config, rng }) => fromResult("secretHitler", sh.setup({ players, config: sh.parseConfig(config), rng })),
    act: (g, { actorId, isHost, action, payload, rng }) => {
      const next = sh.act({ state: g.state, actorId, isHost, action, payload, rng: rng() });
      return next ? { id: "secretHitler", state: next } : null;
    },
    playerView: (g, id) => sh.playerView(g.state, id),
    hostView: (g) => sh.hostView(g.state),
    isDone: (g) => g.state.phase === "ended",
    usedKeys: noKeys,
  },
  boardQuiz: {
    usesSeen: true,
    setup: ({ players, config, rng, seen }) => fromResult("boardQuiz", bq.setup({ players, config: bq.parseConfig(config), rng, avoid: seen })),
    act: (g, { actorId, isHost, action, payload, now }) => {
      const next = bq.act({ state: g.state, actorId, isHost, action, payload, now });
      return next ? { id: "boardQuiz", state: next } : null;
    },
    playerView: (g, id) => bq.playerView(g.state, id),
    hostView: (g) => bq.hostView(g.state),
    isDone: (g) => !!g.state.done,
    deadline: (g) => { const c = g.state.current; return c && c.stage === "answer" && c.winner === null && c.endsAt ? c.endsAt : null; },
    usedKeys: (g) => bq.questionsUsed(g.state),
  },
  charades: {
    usesSeen: true,
    setup: ({ players, config, rng, seen }) => fromResult("charades", ch.setup({ players, config: ch.parseConfig(config), rng, avoid: seen })),
    act: (g, { actorId, isHost, action, payload, now }) => {
      const next = ch.act({ state: g.state, actorId, isHost, action, payload, now });
      return next ? { id: "charades", state: next } : null;
    },
    playerView: (g, id) => ch.playerView(g.state, id),
    hostView: (g) => ch.hostView(g.state),
    isDone: (g) => !!g.state.done,
    usedKeys: (g) => g.state.used,
  },
  whoAmI: {
    usesSeen: true,
    setup: ({ players, config, rng, seen }) => fromResult("whoAmI", wai.setup({ players, config: wai.parseConfig(config), rng, avoid: seen })),
    act: (g, { actorId, isHost, action, payload, now, rng }) => {
      const next = wai.act({ state: g.state, actorId, isHost, action, payload, rng: rng(), now });
      return next ? { id: "whoAmI", state: next } : null;
    },
    playerView: (g, id) => wai.playerView(g.state, id),
    hostView: (g) => wai.hostView(g.state),
    isDone: (g) => !!g.state.done,
    deadline: (g) => g.state.guessEndsAt ?? null,
    usedKeys: (g) => g.state.used,
  },
  drawing: {
    usesSeen: true,
    setup: ({ players, config, rng, now, seen }) => fromResult("drawing", dr.setup({ players, config: dr.parseConfig(config), rng, now, avoid: seen })),
    act: (g, { actorId, isHost, action, payload, now }) => {
      const next = dr.act({ state: g.state, actorId, isHost, action, payload, now });
      return next ? { id: "drawing", state: next } : null;
    },
    playerView: (g, id) => dr.playerView(g.state, id),
    hostView: (g) => dr.hostView(g.state),
    isDone: (g) => !!g.state.done,
    usedKeys: (g) => g.state.used,
  },
  wordChain: {
    usesSeen: false,
    setup: ({ players, config, now }) => fromResult("wordChain", wc.setup({ players, config: wc.parseConfig(config), now })),
    act: (g, { actorId, isHost, action, payload, now }) => {
      const next = wc.act({ state: g.state, actorId, isHost, action, payload, now });
      return next ? { id: "wordChain", state: next } : null;
    },
    playerView: (g, id) => wc.playerView(g.state, id),
    hostView: (g) => wc.hostView(g.state),
    isDone: (g) => !!g.state.done,
    deadline: (g) => g.state.endsAt || null,
    usedKeys: noKeys,
  },
  fiveRight: {
    usesSeen: true,
    setup: ({ players, config, rng, now, seen }) => fromResult("fiveRight", fr.setup({ players, config: fr.parseConfig(config), rng, now, avoid: seen })),
    act: (g, { actorId, isHost, action, payload, now }) => {
      const next = fr.act({ state: g.state, actorId, isHost, action, payload, now });
      return next ? { id: "fiveRight", state: next } : null;
    },
    playerView: (g, id) => fr.playerView(g.state, id),
    hostView: (g) => fr.hostView(g.state),
    isDone: (g) => g.state.stage === "done",
    usedKeys: (g) => g.state.prompts.map(fr.promptKey),
  },
  scale: {
    usesSeen: false,
    setup: ({ players, config, rng }) => fromResult("scale", sc.setup({ players, config: sc.parseConfig(config), rng })),
    act: (g, { actorId, isHost, action, payload, now }) => {
      const next = sc.act({ state: g.state, actorId, isHost, action, payload, now });
      return next ? { id: "scale", state: next } : null;
    },
    playerView: (g, id) => sc.playerView(g.state, id),
    hostView: (g) => sc.hostView(g.state),
    isDone: (g) => !!g.state.done,
    deadline: (g) => { const r = g.state.rounds[g.state.round]; return r && r.stage === "guess" && r.endsAt ? r.endsAt : null; },
    usedKeys: noKeys,
  },
  oneHint: {
    usesSeen: true,
    setup: ({ players, config, rng, seen }) => fromResult("oneHint", oh.setup({ players, config: oh.parseConfig(config), rng, avoid: seen })),
    act: (g, { actorId, isHost, action, payload, now }) => {
      const next = oh.act({ state: g.state, actorId, isHost, action, payload, now });
      return next ? { id: "oneHint", state: next } : null;
    },
    playerView: (g, id) => oh.playerView(g.state, id),
    hostView: (g) => oh.hostView(g.state),
    isDone: (g) => !!g.state.done,
    deadline: (g) => { const r = g.state.rounds[g.state.round]; return r && r.stage === "guess" && r.endsAt ? r.endsAt : null; },
    usedKeys: (g) => oh.usedWordKeys(g.state),
  },
  auction: {
    usesSeen: false,
    setup: ({ players, config, rng, now }) => fromResult("auction", au.setup({ players, config: au.parseConfig(config), rng, now })),
    act: (g, { actorId, isHost, action, payload, now }) => {
      const next = au.act({ state: g.state, actorId, isHost, action, payload, now });
      return next ? { id: "auction", state: next } : null;
    },
    playerView: (g, id) => au.playerView(g.state, id),
    hostView: (g) => au.hostView(g.state),
    isDone: (g) => g.state.stage === "done",
    usedKeys: noKeys,
  },
  cipher: {
    usesSeen: true,
    setup: ({ players, config, rng, now, seen }) => fromResult("cipher", cp.setup({ players, config: cp.parseConfig(config), rng, now, avoid: seen })),
    act: (g, { actorId, isHost, action, payload, now }) => {
      const next = cp.act({ state: g.state, actorId, isHost, action, payload, now });
      return next ? { id: "cipher", state: next } : null;
    },
    playerView: (g, id) => cp.playerView(g.state, id),
    hostView: (g) => cp.hostView(g.state),
    isDone: (g) => !!g.state.done,
    deadline: (g) => g.state.endsAt || null,
    usedKeys: (g) => g.state.used,
  },
  letters: {
    usesSeen: false,
    needs: "dictionary",
    setup: ({ players, config, rng, now }) => fromResult("letters", lt.setup({ players, rng, config: lt.parseConfig(config), now })),
    act: (g, { actorId, isHost, action, payload, now, rng, dictionary }) => {
      const next = lt.act({ state: g.state, actorId, action, payload, dictionary, now, isHost, rng: rng() });
      return next ? { id: "letters", state: next } : null;
    },
    playerView: (g, id) => lt.playerView(g.state, id),
    hostView: (g) => lt.hostView(g.state),
    isDone: (g) => !!g.state.done,
    deadline: (g) => g.state.endsAt || null,
    usedKeys: noKeys,
  },
};

// Used by the room. The adapter for a game's id is the one whose state type is that game's, so the casts at this
// boundary only undo TypeScript's loss of that link; REGISTRY itself is fully typed.
// At run time an id with no adapter still fails closed: no view, not finished, nothing used (ARCH-003).
type AnyAdapter = GameAdapter<GameId>;
export const adapterFor = (game: Game): AnyAdapter | undefined => REGISTRY[game.id] as unknown as AnyAdapter | undefined;
// Each adapter returns its own game's view; the wire type is the union of all of them (ARCH-022). The cast is the one
// place a game's view joins that union.
export const playerViewOf = (game: Game, id: string): GameView | null => (adapterFor(game)?.playerView(game as never, id) ?? null) as GameView | null;
export const hostViewOf = (game: Game): GameView | null => (adapterFor(game)?.hostView(game as never) ?? null) as GameView | null;
export const isDoneGame = (game: Game): boolean => adapterFor(game)?.isDone(game as never) ?? false;
export const usedKeysOfGame = (game: Game): string[] => adapterFor(game)?.usedKeys(game as never) ?? [];

// The time at which the server must run this game's timeout, or null when no timed round is running (ARCH-020).
export const deadlineOfGame = (game: Game): number | null => {
  if (isDoneGame(game)) return null;
  return adapterFor(game)?.deadline?.(game as never) ?? null;
};

// Applies one player action to a running game. Null means the rules refused it (or the id has no adapter).
export const actOn = (game: Game, input: ActInput): Game | null => {
  const adapter = adapterFor(game);
  return adapter ? (adapter.act(game as never, input) as Game | null) : null;
};
