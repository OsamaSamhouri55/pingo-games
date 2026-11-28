import { normaliseAnswer } from "@pingo/engine";

// سلسلة الكلمات (word chain). Players take turns saying a word out loud and typing it. Each word must start with the
// last letter of the word before it, and no word may repeat. A wrong or repeated word costs a life. The last player
// with lives left wins. Words are checked by rule only. Each turn has a time limit; running out costs a life.

export const LIVES = 3;
// Settings (design: setups, Word chain): lives, turn time, and the loose last-letter rule.
export interface WCConfig { lives: number; turnSeconds: number; loose: boolean }
export const DEFAULT_CONFIG: WCConfig = { lives: LIVES, turnSeconds: 12, loose: true };
export const parseConfig = (raw: unknown): WCConfig => {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const clamp = (v: unknown, min: number, max: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : d);
  return { lives: clamp(r.lives, 1, 5, LIVES), turnSeconds: clamp(r.turnSeconds, 5, 60, 12), loose: typeof r.loose === "boolean" ? r.loose : true };
};

export interface WordChainState {
  config: WCConfig;
  endsAt: number;               // when the current turn's time runs out
  lastLetters: string[];        // letters the next word may start with (empty = any letter)
  players: { id: string; name: string }[];
  lives: Record<string, number>;
  order: string[];              // the players still in the chain, in turn order
  turn: number;                 // index into order
  lastLetter: string | null;    // the letter the next word must start with (null = anything)
  used: string[];               // normalised words already said
  history: { playerId: string; text: string; ok: boolean }[];
  done: boolean;
  winner: string | null;
}

export type SetupResult = { ok: true; state: WordChainState } | { ok: false; error: "too_few_players" };

export function setup(players: { id: string; name: string }[], config: WCConfig = DEFAULT_CONFIG, now = 0): SetupResult {
  if (players.length < 2) return { ok: false, error: "too_few_players" };
  return {
    ok: true,
    state: {
      config, endsAt: now + config.turnSeconds * 1000, lastLetters: [],
      players, lives: Object.fromEntries(players.map((p) => [p.id, config.lives])), order: players.map((p) => p.id),
      turn: 0, lastLetter: null, used: [], history: [], done: false, winner: null,
    },
  };
}

// Letters of a word: no tashkeel or tatweel, lower case, letters only, and without a leading Arabic article "ال".
const TASHKEEL = /[\u064B-\u065F\u0670\u0640]/g;
const HAMZA_SEATS: Record<string, string> = { "أ": "ا", "إ": "ا", "آ": "ا", "ؤ": "و", "ئ": "ي" };
function lettersOf(word: string): string[] {
  const clean = word.replace(TASHKEEL, "").toLowerCase().replace(/[^\p{L}]/gu, "");
  const chars = [...clean];
  return chars.length > 3 && chars[0] === "ا" && chars[1] === "ل" ? chars.slice(2) : chars;
}
// Loose rule (spec 5.10): ة = ه or ت, ى = ي, hamza ignored. Strict: the letter as written.
export function startLetter(word: string, loose: boolean): string {
  const c = lettersOf(word)[0] ?? "";
  if (!loose) return c;
  if (c === "ى") return "ي";
  return HAMZA_SEATS[c] ?? c;
}
export function endLetters(word: string, loose: boolean): string[] {
  let chars = lettersOf(word);
  if (loose) while (chars.length > 1 && chars[chars.length - 1] === "ء") chars = chars.slice(0, -1);
  const c = chars[chars.length - 1] ?? "";
  if (!loose) return c ? [c] : [];
  if (c === "ة") return ["ه", "ت"];
  if (c === "ى") return ["ي"];
  return [HAMZA_SEATS[c] ?? c];
}
// Kept for callers that want one letter with the loose rule.
export function lastLetterOf(word: string): string { return endLetters(word, true)[0] ?? ""; }
export function firstLetterOf(word: string): string { return startLetter(word, true); }

function loseLife(s: WordChainState, id: string) {
  s.lives[id] -= 1;
  if (s.lives[id] <= 0) {
    s.order = s.order.filter((x) => x !== id);
    if (s.turn >= s.order.length) s.turn = 0;
  }
  if (s.order.length <= 1) {
    s.done = true;
    s.winner = s.order[0] ?? null;
  }
}

function advance(s: WordChainState, now: number) {
  if (!s.done) s.turn = (s.turn + 1) % s.order.length;
  s.endsAt = now + s.config.turnSeconds * 1000;
}

export interface Ctx { now: number }

export function act(state: WordChainState, actor: string, isHost: boolean, action: string, payload: unknown, ctx: Ctx): WordChainState | null {
  if (state.done) return null;
  const s = JSON.parse(JSON.stringify(state)) as WordChainState;
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const current = s.order[s.turn];
  let ok = false;
  switch (action) {
    case "word": {
      if (actor !== current || typeof p.text !== "string") break;
      const text = p.text.trim().slice(0, 30);
      const key = normaliseAnswer(text).replace(/ /g, "");
      if (!key) break;
      const startsRight = s.lastLetters.length === 0 || s.lastLetters.includes(startLetter(text, s.config.loose));
      const fresh = !s.used.includes(key);
      const valid = startsRight && fresh && key.length >= 2;
      s.history.push({ playerId: actor, text, ok: valid });
      if (valid) {
        s.used.push(key);
        s.lastLetters = endLetters(text, s.config.loose);
        s.lastLetter = s.lastLetters.join(" / ") || null;
        advance(s, ctx.now);
      } else {
        loseLife(s, actor);
        if (!s.done) advance(s, ctx.now);
      }
      ok = true;
      break;
    }
    case "timeout": // the big screen reports the turn's time ran out; the server checks the clock itself
      if (!isHost || ctx.now < s.endsAt - 1000) break;
      s.history.push({ playerId: current, text: "", ok: false });
      loseLife(s, current);
      if (!s.done) advance(s, ctx.now);
      ok = true;
      break;
    case "end":
      if (!isHost) break;
      s.done = true;
      ok = true;
      break;
  }
  return ok ? s : null;
}

export interface WordChainHostView {
  game: "wordChain"; kind: "table";
  players: { id: string; name: string; lives: number; playing: boolean; current: boolean }[];
  lastLetter: string | null;
  history: { name: string; text: string; ok: boolean }[];
  endsAt: number;
  turnSeconds: number;
  done: boolean;
  winner: string | null;
}
export interface WordChainPlayerView extends Omit<WordChainHostView, "kind"> {
  kind: "player";
  me: { id: string; lives: number; isMyTurn: boolean };
}

function base(s: WordChainState): WordChainHostView {
  const name = (id: string) => s.players.find((p) => p.id === id)?.name ?? "";
  const current = s.order[s.turn];
  return {
    game: "wordChain", kind: "table",
    players: s.players.map((p) => ({ id: p.id, name: p.name, lives: s.lives[p.id], playing: s.order.includes(p.id), current: !s.done && current === p.id })),
    lastLetter: s.lastLetter,
    history: s.history.slice(-8).map((h) => ({ name: name(h.playerId), text: h.text, ok: h.ok })),
    endsAt: s.endsAt,
    turnSeconds: s.config.turnSeconds,
    done: s.done,
    winner: s.winner,
  };
}

export function hostView(s: WordChainState): WordChainHostView { return base(s); }

export function playerView(s: WordChainState, id: string): WordChainPlayerView | WordChainHostView {
  if (!s.players.some((p) => p.id === id)) return base(s);
  return { ...base(s), kind: "player", me: { id, lives: s.lives[id], isMyTurn: !s.done && s.order[s.turn] === id } };
}
