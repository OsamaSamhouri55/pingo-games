import { makeTeams, normaliseAnswer, unseenFirst, type Rng } from "@pingo/engine";
import { WORDS, type Word } from "./words";

// تلميح واحد (One Hint), an original co-op game. Each round one player guesses a secret word.
// Everyone else sees the word and gives ONE word as a clue, in secret. The clues are shown together;
// any two clues that match, and any clue that is the word itself, are removed. The guesser then guesses.
// Score: one point for each correct guess.

export const MIN_PLAYERS = 3;
export const MAX_ROUNDS = 10;
// hints: one-word clues each non-guesser gives per round (1 to 3). guessSeconds: the time to guess (30, 45 or 60).
// teams: 0 = everyone plays together (the design default); 2 = two teams take turns guessing and score separately;
// everyone else still gives clues, whichever team they are on.
export interface HintConfig { rounds: number; hints: number; guessSeconds: number; teams: 0 | 2 }
export const GUESS_SECONDS = [30, 45, 60] as const;
export const parseConfig = (raw: unknown): HintConfig => {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const n = typeof r.rounds === "number" && Number.isFinite(r.rounds) ? Math.round(r.rounds) : 5;
  const hints = typeof r.hints === "number" && [1, 2, 3].includes(r.hints) ? r.hints : 1;
  const secs = typeof r.guessSeconds === "number" && (GUESS_SECONDS as readonly number[]).includes(r.guessSeconds) ? r.guessSeconds : 45;
  return { rounds: Math.min(MAX_ROUNDS, Math.max(1, n)), hints, guessSeconds: secs, teams: r.teams === 2 ? 2 : 0 };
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
  endsAt?: number;            // when the guess time runs out (set at the reveal)
}
export interface HintTeam { id: string; name: string; members: string[]; colour: number; score: number }
export interface HintState {
  config: HintConfig;
  players: { id: string; name: string }[];
  rounds: HintRound[];
  round: number;
  score: number;
  done: boolean;
  teams?: HintTeam[];         // two-team games only
}

export type SetupResult = { ok: true; state: HintState } | { ok: false; error: "too_few_players" | "too_many_rounds" };

export function setup(players: { id: string; name: string }[], config: HintConfig, rng: Rng, avoid: ReadonlySet<string> = new Set()): SetupResult {
  if (players.length < MIN_PLAYERS) return { ok: false, error: "too_few_players" };
  if (config.rounds > WORDS.length) return { ok: false, error: "too_many_rounds" };
  const words = unseenFirst(WORDS, wordKey, seenWordKeys(avoid), rng).slice(0, config.rounds);
  let guesserFor: (i: number) => string;
  let teams: HintTeam[] | undefined;
  if (config.teams === 2) {
    // two teams take turns: round i is guessed by the next member of team i % 2
    teams = makeTeams(players.map((p) => p.id), 2, rng).map((t, i) => ({ id: t.id, name: `الفريق ${i + 1}`, members: t.members, colour: i, score: 0 }));
    if (teams.length < 2) return { ok: false, error: "too_few_players" };
    const queues = teams.map((t) => rng.shuffle(t.members));
    guesserFor = (i) => queues[i % 2][Math.floor(i / 2) % queues[i % 2].length];
  } else {
    const order = rng.shuffle(players.map((p) => p.id));
    guesserFor = (i) => order[i % order.length];
  }
  const rounds: HintRound[] = words.map((word, i) => ({
    guesserId: guesserFor(i), word, clues: [], shown: [], guess: null, correct: null, stage: "clues" as Stage,
  }));
  return { ok: true, state: { config, players, rounds, round: 0, score: 0, done: false, ...(teams ? { teams } : {}) } };
}

// The key a used word is remembered by (no-repeat across games).
// A game already running at deploy has words saved without an id: those fall back to the English text.
export const wordKey = (w: Word) => "hint:" + (w.id || w.en);
// Before ARCH-007 a word was remembered by its English text. Those seen rows still count, so old history is kept.
const legacyWordKey = (w: Word) => "hint:" + w.en;
export function seenWordKeys(avoid: ReadonlySet<string>): Set<string> {
  const out = new Set(avoid);
  for (const w of WORDS) if (avoid.has(legacyWordKey(w))) out.add(wordKey(w));
  return out;
}
export const usedWordKeys = (s: HintState): string[] => s.rounds.map((r) => wordKey(r.word));

export interface Ctx { now: number }

const cur = (s: HintState) => s.rounds[s.round];
const oneWord = (t: string) => {
  const clean = t.trim();
  return clean.length >= 1 && clean.length <= 20 && !/\s/.test(clean);
};

export function act(state: HintState, actor: string, isHost: boolean, action: string, payload: unknown, ctx: Ctx): HintState | null {
  if (state.done) return null;
  const s = JSON.parse(JSON.stringify(state)) as HintState;
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const r = cur(s);
  let ok = false;
  switch (action) {
    case "clue": { // a non-guesser gives one word per hint (up to the number of hints) in a round
      if (r.stage !== "clues" || actor === r.guesserId || !s.players.some((x) => x.id === actor)) break;
      if (r.clues.filter((c) => c.playerId === actor).length >= s.config.hints || typeof p.text !== "string" || !oneWord(p.text)) break;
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
      r.endsAt = ctx.now + s.config.guessSeconds * 1000;
      ok = true;
      break;
    }
    case "timeout": { // the guess time ran out: a wrong guess; the server checks the clock
      if (!isHost || r.stage !== "guess" || !r.endsAt || ctx.now < r.endsAt - 1000) break;
      r.correct = false;
      r.stage = "judged";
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
      if (p.correct) {
        s.score += 1;
        const team = s.teams?.find((t) => t.members.includes(r.guesserId));
        if (team) team.score += 1;
      }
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
  cluesIn: string[];                 // player ids, once per clue given (their words stay hidden)
  givers: number;                    // how many clues are expected this round (players but the guesser, times the hints)
  endsAt: number;                    // when the guess time runs out (0 = not guessing)
  teams: HintTeam[];                 // two-team games: the teams and their scores (empty otherwise)
  shown: string[];                   // clues after the reveal
  guess: string | null;
  word: Word | null;                 // shown on the TV only once the round is judged
  score: number;
  done: boolean;
}
export interface HintPlayerView extends Omit<HintHostView, "kind" | "word"> {
  kind: "player";
  word: Word | null;                 // only the givers see the word; the guesser never does
  me: { id: string; isGuesser: boolean; myClue: string | null; myClues: string[]; cluesLeft: number };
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
    givers: r ? (s.players.length - 1) * s.config.hints : 0,
    endsAt: r && r.stage === "guess" ? r.endsAt ?? 0 : 0,
    teams: s.teams ?? [],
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
  const mine = r ? r.clues.filter((c) => c.playerId === id).map((c) => c.text) : [];
  const word = r && !isGuesser && s.players.some((p) => p.id === id) ? r.word : null;
  const cluesLeft = r && !isGuesser && s.players.some((p) => p.id === id) ? Math.max(0, s.config.hints - mine.length) : 0;
  return { ...rest, kind: "player", word, me: { id, isGuesser, myClue: mine[mine.length - 1] ?? null, myClues: mine, cluesLeft } };
}
