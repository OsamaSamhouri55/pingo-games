import { normaliseAnswer, unseenFirst, type Rng } from "@pingo/engine";
import { WORDS, type Word } from "./words";

// تلميح واحد (One Hint), an original co-op game. Each round one player guesses a secret word.
// Everyone else sees the word and gives ONE word as a clue, in secret. The clues are shown together;
// any two clues that match, and any clue that is the word itself, are removed. The guesser then guesses.
// Score: one point for each correct guess.

export const MIN_PLAYERS = 3;
export const MAX_ROUNDS = 10;
export interface HintConfig { rounds: number }
export const parseConfig = (raw: unknown): HintConfig => {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const n = typeof r.rounds === "number" && Number.isFinite(r.rounds) ? Math.round(r.rounds) : 5;
  return { rounds: Math.min(MAX_ROUNDS, Math.max(1, n)) };
};

export type Stage = "clues" | "guess" | "judged";
export interface HintClue { playerId: string; text: string }
export interface HintRound {
  guesserId: string;
  word: Word;
  clues: HintClue[];          // secret until the reveal
  shown: string[];            // the clues left after removing matches, set at the reveal
  guess: string | null;
  correct: boolean | null;
  stage: Stage;
}
export interface HintState {
  config: HintConfig;
  players: { id: string; name: string }[];
  rounds: HintRound[];
  round: number;
  score: number;
  done: boolean;
}

export type SetupResult = { ok: true; state: HintState } | { ok: false; error: "too_few_players" | "too_many_rounds" };

export function setup(players: { id: string; name: string }[], config: HintConfig, rng: Rng, avoid: ReadonlySet<string> = new Set()): SetupResult {
  if (players.length < MIN_PLAYERS) return { ok: false, error: "too_few_players" };
  if (config.rounds > WORDS.length) return { ok: false, error: "too_many_rounds" };
  const order = rng.shuffle(players.map((p) => p.id));
  const words = unseenFirst(WORDS, (w) => "hint:" + w.en, avoid, rng).slice(0, config.rounds);
  const rounds: HintRound[] = words.map((word, i) => ({
    guesserId: order[i % order.length], word, clues: [], shown: [], guess: null, correct: null, stage: "clues" as Stage,
  }));
  return { ok: true, state: { config, players, rounds, round: 0, score: 0, done: false } };
}

// The key a used word is remembered by (no-repeat across games).
export const wordKey = (w: Word) => "hint:" + w.en;
export const usedWordKeys = (s: HintState): string[] => s.rounds.map((r) => wordKey(r.word));

export interface Ctx { now: number }

const cur = (s: HintState) => s.rounds[s.round];
const oneWord = (t: string) => {
  const clean = t.trim();
  return clean.length >= 1 && clean.length <= 20 && !/\s/.test(clean);
};

export function act(state: HintState, actor: string, isHost: boolean, action: string, payload: unknown, _ctx: Ctx): HintState | null {
  if (state.done) return null;
  const s = JSON.parse(JSON.stringify(state)) as HintState;
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const r = cur(s);
  let ok = false;
  switch (action) {
    case "clue": { // a non-guesser gives their one word (each player once per round)
      if (r.stage !== "clues" || actor === r.guesserId || !s.players.some((x) => x.id === actor)) break;
      if (r.clues.some((c) => c.playerId === actor) || typeof p.text !== "string" || !oneWord(p.text)) break;
      r.clues.push({ playerId: actor, text: p.text.trim() });
      ok = true;
      break;
    }
    case "reveal": { // the host reveals the clues; matching clues and clues equal to the word are removed
      if (!isHost || r.stage !== "clues") break;
      const counts = new Map<string, number>();
      for (const c of r.clues) {
        const k = normaliseAnswer(c.text);
        counts.set(k, (counts.get(k) ?? 0) + 1);
      }
      const forbidden = new Set([normaliseAnswer(r.word.ar), normaliseAnswer(r.word.en)]);
      r.shown = r.clues
        .filter((c) => {
          const k = normaliseAnswer(c.text);
          return counts.get(k) === 1 && !forbidden.has(k);
        })
        .map((c) => c.text);
      r.stage = "guess";
      ok = true;
      break;
    }
    case "guess": { // the guesser types a guess
      if (actor !== r.guesserId || r.stage !== "guess" || typeof p.text !== "string") break;
      const text = p.text.trim().slice(0, 30);
      if (!text) break;
      r.guess = text;
      ok = true;
      break;
    }
    case "judge": { // the host marks the guess right or wrong
      if (!isHost || r.stage !== "guess" || typeof p.correct !== "boolean") break;
      r.correct = p.correct;
      if (p.correct) s.score += 1;
      r.stage = "judged";
      ok = true;
      break;
    }
    case "next":
      if (!isHost || r.stage !== "judged") break;
      if (s.round + 1 >= s.rounds.length) s.done = true;
      else s.round += 1;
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

export interface HintHostView {
  game: "oneHint"; kind: "table";
  players: { id: string; name: string }[];
  round: number;
  rounds: number;
  stage: Stage;
  guesserName: string;
  cluesIn: string[];                 // player ids who have given a clue (their words stay hidden)
  givers: number;                    // how many clues are expected this round
  shown: string[];                   // clues after the reveal
  guess: string | null;
  word: Word | null;                 // shown on the TV only once the round is judged
  score: number;
  done: boolean;
}
export interface HintPlayerView extends Omit<HintHostView, "kind" | "word"> {
  kind: "player";
  word: Word | null;                 // only the givers see the word; the guesser never does
  me: { id: string; isGuesser: boolean; myClue: string | null };
}

function base(s: HintState): HintHostView {
  const r = s.done ? null : cur(s);
  const guesser = r ? s.players.find((p) => p.id === r.guesserId) : null;
  return {
    game: "oneHint", kind: "table",
    players: s.players,
    round: Math.min(s.round + 1, s.rounds.length),
    rounds: s.rounds.length,
    stage: r ? r.stage : "judged",
    guesserName: guesser ? guesser.name : "",
    cluesIn: r ? r.clues.map((c) => c.playerId) : [],
    givers: r ? s.players.length - 1 : 0,
    shown: r && r.stage !== "clues" ? r.shown : [],
    guess: r ? r.guess : null,
    word: null,
    score: s.score,
    done: s.done,
  };
}

export function hostView(s: HintState): HintHostView {
  const r = s.done ? null : cur(s);
  return { ...base(s), word: r && r.stage === "judged" ? r.word : null };
}

export function playerView(s: HintState, id: string): HintPlayerView | HintHostView {
  const r = s.done ? null : cur(s);
  const isGuesser = !!r && r.guesserId === id;
  const b = base(s);
  const { word: _hidden, ...rest } = b;
  void _hidden;
  const myClue = r ? (r.clues.find((c) => c.playerId === id)?.text ?? null) : null;
  const word = r && !isGuesser && s.players.some((p) => p.id === id) ? r.word : null;
  return { ...rest, kind: "player", word, me: { id, isGuesser, myClue } };
}
