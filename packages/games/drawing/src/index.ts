import { makeTeams, matchAnswer, type Rng } from "@pingo/engine";
import { WORDS, wordKey, type Word, type WordCategory } from "@pingo/content/charades/words";
import { unseenFirst } from "@pingo/engine";

// ارسم وخمّن (draw and guess). One player draws a secret word on their phone; everyone else sees the drawing and
// types guesses. A correct guess scores one point for the guesser and one for the drawer, then the next player draws.
// Only the drawer's phone is sent the word, and only the drawer's strokes are accepted.

// category: "all" = every word; otherwise only words of that category (design: setups, Drawing).
export type DrawCategory = "all" | WordCategory;
const CATEGORIES: DrawCategory[] = ["all", "food", "house", "animals", "actions"];
// hint: at half time, the guessers see the first letter of the word (design: default on).
export interface DrawConfig { rounds: number; seconds: number; category?: DrawCategory; hint?: boolean }
export const parseConfig = (raw: unknown): DrawConfig => {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const clamp = (v: unknown, min: number, max: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : d);
  const category = CATEGORIES.includes(r.category as DrawCategory) ? (r.category as DrawCategory) : "all";
  return { rounds: clamp(r.rounds, 1, 10, 3), seconds: clamp(r.seconds, 30, 180, 30), category, hint: r.hint !== false }; // design defaults: 3 rounds, 30 s
};

export type Point = [number, number];
// Pen colours (design: drawing): ink, red, green, gold, and the eraser (paper colour). Missing = ink.
export type StrokeColor = "ink" | "red" | "green" | "gold" | "erase";
const STROKE_COLORS: StrokeColor[] = ["ink", "red", "green", "gold", "erase"];
export interface Stroke { points: Point[]; color?: StrokeColor; seq?: number } // seq: number in the turn order (PERF-004)
// ARCH-029: the most points one round may store. The whole game is saved after every action, so this bounds that write
// (about 140 KB of JSON at most). A round of 180 s of drawing is well under this.
export const MAX_POINTS_PER_ROUND = 8000;
export interface Guess { playerId: string; text: string; correct: boolean }

export interface DrawState {
  config: DrawConfig;
  players: { id: string; name: string }[];
  scores: Record<string, number>;
  order: string[];              // players in drawing order (repeated for each round)
  turnIndex: number;            // index into order
  word: Word | null;            // the current secret word (sent only to the drawer)
  deck: Word[];
  used: string[];                // keys of the words drawn in this game
  strokes: Stroke[];
  strokeSeq?: number;            // last stroke number used in this game (never reused, even after undo)
  guesses: Guess[];
  endsAt: number;
  hintOpen?: boolean;                   // the hint for this turn is open (half time has passed)
  turnsPlayed: number;
  done: boolean;
}

export type SetupResult = { ok: true; state: DrawState } | { ok: false; error: "too_few_players" };

// The words for this game: the chosen category first (unseen words first), then the rest, so the game never runs dry.
function deckFor(config: DrawConfig, avoid: ReadonlySet<string>, rng: Rng): Word[] {
  const c = config.category ?? "all";
  if (c === "all") return unseenFirst(WORDS, wordKey, avoid, rng);
  const inCat = WORDS.filter((w) => w.category === c);
  return [...unseenFirst(inCat, wordKey, avoid, rng), ...unseenFirst(WORDS.filter((w) => w.category !== c), wordKey, avoid, rng)];
}

export function setup(players: { id: string; name: string }[], config: DrawConfig, rng: Rng, now: number, avoid: ReadonlySet<string> = new Set()): SetupResult {
  if (players.length < 2) return { ok: false, error: "too_few_players" };
  const order: string[] = [];
  for (let r = 0; r < config.rounds; r++) order.push(...rng.shuffle(players.map((p) => p.id)));
  const s: DrawState = {
    config, players, scores: Object.fromEntries(players.map((p) => [p.id, 0])), order,
    turnIndex: 0, word: null, deck: deckFor(config, avoid, rng), used: [], strokes: [], strokeSeq: now, guesses: [], endsAt: 0, turnsPlayed: 0, done: false,
  };
  startTurn(s, now);
  return { ok: true, state: s };
}

function startTurn(s: DrawState, now: number) {
  s.word = s.deck.shift() ?? null;
  if (s.word) s.used.push(wordKey(s.word));
  s.strokes = [];
  s.guesses = [];
  s.endsAt = now + s.config.seconds * 1000;
  s.hintOpen = false;
  if (!s.word) s.done = true;
}

const drawer = (s: DrawState) => s.order[s.turnIndex];

function nextTurn(s: DrawState, now: number) {
  s.turnsPlayed += 1;
  s.turnIndex += 1;
  if (s.turnIndex >= s.order.length) { s.done = true; s.word = null; return; }
  startTurn(s, now);
}

export interface Ctx { now: number }

export function act(state: DrawState, actor: string, isHost: boolean, action: string, payload: unknown, ctx: Ctx): DrawState | null {
  if (state.done) return null;
  const s = JSON.parse(JSON.stringify(state)) as DrawState;
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  let ok = false;
  switch (action) {
    case "stroke": { // only the drawer draws
      if (actor !== drawer(s) || !s.word || ctx.now > s.endsAt) break;
      const pts = Array.isArray(p.points) ? p.points.filter((x): x is Point => Array.isArray(x) && x.length === 2 && x.every((n) => typeof n === "number" && n >= 0 && n <= 1)) : [];
      if (pts.length < 2 || pts.length > 500) break;
      if (s.strokes.reduce((n, st) => n + st.points.length, 0) + pts.length > MAX_POINTS_PER_ROUND) break;
      const color = STROKE_COLORS.includes(p.color as StrokeColor) ? (p.color as StrokeColor) : "ink";
      // four decimals is 0.0001 of the canvas, far below a pixel; it keeps each stroke about 2.5x smaller (PERF-004)
      const round4 = (n: number) => Math.round(n * 10000) / 10000;
      const seq = (s.strokeSeq ?? 0) + 1;
      s.strokeSeq = seq;
      s.strokes.push({ points: pts.slice(0, 500).map(([x, y]) => [round4(x), round4(y)] as Point), color, seq });
      ok = true;
      break;
    }
    case "clear":
      if (actor !== drawer(s)) break;
      s.strokes = [];
      ok = true;
      break;
    case "undo": // the drawer takes back their last stroke
      if (actor !== drawer(s) || s.strokes.length === 0) break;
      s.strokes.pop();
      ok = true;
      break;
    case "guess": { // anyone but the drawer types a guess
      if (!s.word || actor === drawer(s) || !s.players.some((x) => x.id === actor) || ctx.now > s.endsAt + 1500) break;
      const text = typeof p.text === "string" ? p.text.trim().slice(0, 40) : "";
      if (!text) break;
      const correct = matchAnswer(text, [{ index: 0, spellings: [s.word.ar, s.word.en] }]) === 0;
      s.guesses.push({ playerId: actor, text, correct });
      if (correct) {
        s.scores[actor] += 1;
        s.scores[drawer(s)] += 1;
        nextTurn(s, ctx.now);
      }
      ok = true;
      break;
    }
    case "hint": // the big screen reports that half the time has passed; the server checks the clock
      if (!isHost || !s.word || !s.config.hint || s.hintOpen || ctx.now < s.endsAt - (s.config.seconds * 1000) / 2 - 1000) break;
      s.hintOpen = true;
      ok = true;
      break;
    case "skip": // the drawer or host gives up on the word
      if (!s.word || (actor !== drawer(s) && !isHost)) break;
      nextTurn(s, ctx.now);
      ok = true;
      break;
    case "end":
      if (!isHost) break;
      s.done = true;
      s.word = null;
      ok = true;
      break;
  }
  return ok ? s : null;
}

export interface DrawHostView {
  game: "drawing"; kind: "table";
  players: { id: string; name: string; score: number; drawing: boolean }[];
  drawerName: string;
  strokes: Stroke[];
  guesses: { name: string; text: string; correct: boolean }[];
  endsAt: number;
  turnsLeft: number;
  done: boolean;
  winners: string[];
  hintAt: number;                       // when half the time has passed (0 = no hint this turn)
  hint: string | null;                  // the first letter of the word, once the hint is open
}
export interface DrawPlayerView extends Omit<DrawHostView, "kind"> {
  kind: "player";
  me: { id: string; isDrawer: boolean };
  word: Word | null;     // only the drawer sees it
}

function base(s: DrawState): DrawHostView {
  const best = Math.max(...Object.values(s.scores));
  const name = (id: string) => s.players.find((p) => p.id === id)?.name ?? "";
  return {
    game: "drawing", kind: "table",
    players: s.players.map((p) => ({ id: p.id, name: p.name, score: s.scores[p.id], drawing: !s.done && drawer(s) === p.id })),
    drawerName: s.done ? "" : name(drawer(s)),
    strokes: s.strokes,
    guesses: s.guesses.map((g) => ({ name: name(g.playerId), text: g.correct ? "" : g.text, correct: g.correct })),
    endsAt: s.endsAt,
    turnsLeft: Math.max(0, s.order.length - s.turnIndex),
    done: s.done,
    winners: s.done ? s.players.filter((p) => s.scores[p.id] === best).map((p) => p.id) : [],
    hintAt: s.word && !s.done && s.config.hint !== false ? s.endsAt - (s.config.seconds * 1000) / 2 : 0,
    hint: s.word && !s.done && s.hintOpen ? s.word.ar.charAt(0) : null,
  };
}

export function hostView(s: DrawState): DrawHostView { return base(s); }

export function playerView(s: DrawState, id: string): DrawPlayerView | DrawHostView {
  if (!s.players.some((p) => p.id === id)) return base(s);
  const isDrawer = !s.done && drawer(s) === id;
  return { ...base(s), kind: "player", me: { id, isDrawer }, word: isDrawer ? s.word : null };
}
