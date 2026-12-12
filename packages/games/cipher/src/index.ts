import { normaliseAnswer, teamIndexOf, unseenFirst, type Rng } from "@pingo/engine";
import { WORDS, WORDS_EN } from "./words";

// شفرة (Cipher): an original word-grid team game (rules: design assets, content/shifra-rules.md).
// Two teams (0 = red, 1 = green), each with a spymaster. 25 words; a hidden key gives each word to team 0, team 1,
// neutral or the assassin. The spymaster gives a one-word clue and a number; the operatives guess up to N + 1 words.
// The key goes only to the two spymasters. The TV and the operatives see a word's colour only once it is revealed.

export const SIZE = 25;
export type Key = "t0" | "t1" | "n" | "x";
export type Team = 0 | 1;
const MIN_PLAYERS = 4;
const MAX_PLAYERS = 10;

// clueSeconds / guessSeconds: the time for the spymaster's clue and for the guesses. 0 = no limit (design default).
export interface CipherConfig {
  clueSeconds: number;
  guessSeconds: number;
  spymasters: [string, string] | null;   // chosen by the host (red, green); null = random
}
export const parseConfig = (raw: unknown): CipherConfig => {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const secs = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? (v <= 0 ? 0 : Math.min(180, Math.max(20, Math.round(v)))) : 0);
  const sm = Array.isArray(r.spymasters) && r.spymasters.length === 2 && r.spymasters.every((x) => typeof x === "string") && r.spymasters[0] !== r.spymasters[1]
    ? (r.spymasters as [string, string]) : null;
  return { clueSeconds: secs(r.clueSeconds), guessSeconds: secs(r.guessSeconds), spymasters: sm };
};

export type ClueError = "empty" | "one_word" | "on_board";

export interface CipherState {
  config: CipherConfig;
  players: { id: string; name: string }[];
  teams: [{ members: string[]; spymaster: string }, { members: string[]; spymaster: string }];
  words: string[];
  wordsEn: string[];                 // the English word for each board word, same index
  key: Key[];
  revealed: boolean[];
  starting: Team;
  turn: Team;
  stage: "clue" | "guess";
  clue: { word: string; n: number } | null;
  guessesLeft: number;
  endsAt: number;                       // 0 = no timer
  clues: { team: Team; word: string; n: number }[];
  lastGuess: { cell: number; team: Team } | null;
  rejected: { team: Team; error: ClueError } | null;   // only the spymaster of that team sees it
  winner: Team | null;
  winReason: "words" | "assassin" | null;
  done: boolean;
  used: string[];                       // word keys, stored as seen per player
}

export const wordKey = (w: string) => "cipher:" + w;
export type SetupResult = { ok: true; state: CipherState } | { ok: false; error: "too_few_players" | "too_many_players" };

export function setup(players: { id: string; name: string }[], config: CipherConfig, rng: Rng, now = 0, avoid: ReadonlySet<string> = new Set()): SetupResult {
  if (players.length < MIN_PLAYERS) return { ok: false, error: "too_few_players" };
  if (players.length > MAX_PLAYERS) return { ok: false, error: "too_many_players" };
  const ids = players.map((p) => p.id);
  const chosen = config.spymasters && config.spymasters.every((id) => ids.includes(id)) ? config.spymasters : null;
  const rest = rng.shuffle(ids.filter((id) => !chosen?.includes(id)));
  const members: [string[], string[]] = chosen ? [[chosen[0]], [chosen[1]]] : [[], []];
  // Fill the smaller team first, so the split is even (and each team gets at least two players).
  for (const id of rest) (members[0].length <= members[1].length ? members[0] : members[1]).push(id);
  const teams: CipherState["teams"] = [
    { members: members[0], spymaster: chosen ? chosen[0] : members[0][0] },
    { members: members[1], spymaster: chosen ? chosen[1] : members[1][0] },
  ];
  const words = unseenFirst(WORDS, wordKey, avoid, rng).slice(0, SIZE);
  const wordsEn = words.map((w) => WORDS_EN[WORDS.indexOf(w)]);
  const starting: Team = rng.int(2) === 0 ? 0 : 1;
  const other: Team = starting === 0 ? 1 : 0;
  const key = rng.shuffle<Key>([
    ...Array<Key>(9).fill(`t${starting}`), ...Array<Key>(8).fill(`t${other}`), ...Array<Key>(7).fill("n"), "x",
  ]);
  return {
    ok: true,
    state: {
      config: { ...config, spymasters: chosen }, players, teams, words, wordsEn, key, revealed: Array(SIZE).fill(false),
      starting, turn: starting, stage: "clue", clue: null, guessesLeft: 0,
      endsAt: config.clueSeconds > 0 ? now + config.clueSeconds * 1000 : 0,
      clues: [], lastGuess: null, rejected: null, winner: null, winReason: null, done: false,
      used: words.map(wordKey),
    },
  };
}

// A clue is one word, not a board word and not containing one (after normalising: ة = ه, ى = ي, no hamza, no ال).
export function checkClue(clue: string, board: string[]): ClueError | null {
  const raw = clue.trim();
  if (!raw) return "empty";
  if (/\s/.test(raw)) return "one_word";
  const c = normaliseAnswer(raw).replace(/ /g, "");
  if (!c) return "empty";
  for (const w of board) {
    const b = normaliseAnswer(w).replace(/ /g, "");
    if (!b) continue;
    if (c === b || (b.length >= 3 && c.includes(b)) || (c.length >= 3 && b.includes(c))) return "on_board";
  }
  return null;
}

const teamLeft = (s: CipherState, t: Team) => s.key.filter((k, i) => k === `t${t}` && !s.revealed[i]).length;
const teamTotal = (s: CipherState, t: Team) => s.key.filter((k) => k === `t${t}`).length;

function endTurn(s: CipherState, now: number) {
  s.turn = s.turn === 0 ? 1 : 0;
  s.stage = "clue";
  s.clue = null;
  s.guessesLeft = 0;
  s.rejected = null;
  s.endsAt = s.config.clueSeconds > 0 ? now + s.config.clueSeconds * 1000 : 0;
}
function win(s: CipherState, t: Team, reason: "words" | "assassin") {
  s.winner = t;
  s.winReason = reason;
  s.done = true;
  s.endsAt = 0;
}

export interface Ctx { now?: number }

export function act(state: CipherState, actor: string, isHost: boolean, action: string, payload: unknown, ctx: Ctx = {}): CipherState | null {
  if (state.done) return null;
  const s = JSON.parse(JSON.stringify(state)) as CipherState;
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const now = ctx.now ?? 0;
  const myTeam = teamIndexOf(s.teams, actor);
  const spymaster = myTeam !== null && s.teams[myTeam].spymaster === actor;

  switch (action) {
    case "clue": {
      if (s.stage !== "clue" || myTeam !== s.turn || !spymaster) return null;
      const n = typeof p.n === "number" && Number.isInteger(p.n) ? p.n : -1;
      if (n < 0 || n > 9 || typeof p.word !== "string") return null;
      const error = checkClue(p.word, [...s.words, ...s.wordsEn]);
      if (error) { s.rejected = { team: s.turn, error }; return s; }   // a bad clue does not cost the turn
      const word = p.word.trim().slice(0, 30);
      s.clue = { word, n };
      s.clues.push({ team: s.turn, word, n });
      s.stage = "guess";
      s.guessesLeft = n === 0 || n === 9 ? SIZE : n + 1;   // 0 and 9 mean "no limit"
      s.rejected = null;
      s.endsAt = s.config.guessSeconds > 0 ? now + s.config.guessSeconds * 1000 : 0;
      return s;
    }
    case "guess": {
      if (s.stage !== "guess" || myTeam !== s.turn || spymaster) return null;
      const cell = typeof p.cell === "number" && Number.isInteger(p.cell) ? p.cell : -1;
      if (cell < 0 || cell >= SIZE || s.revealed[cell]) return null;
      s.revealed[cell] = true;
      s.lastGuess = { cell, team: s.turn };
      const k = s.key[cell];
      const other: Team = s.turn === 0 ? 1 : 0;
      if (k === "x") { win(s, other, "assassin"); return s; }
      if (teamLeft(s, 0) === 0) { win(s, 0, "words"); return s; }
      if (teamLeft(s, 1) === 0) { win(s, 1, "words"); return s; }
      if (k === `t${s.turn}`) {
        s.guessesLeft -= 1;
        if (s.guessesLeft <= 0) endTurn(s, now);
      } else {
        endTurn(s, now);   // neutral or the other team's word
      }
      return s;
    }
    case "endTurn":
      if (s.stage !== "guess" || myTeam !== s.turn || spymaster) return null;
      endTurn(s, now);
      return s;
    case "timeout": // the big screen reports the time ran out; the server checks the clock
      if (!isHost || !s.endsAt || now < s.endsAt - 1000) return null;
      endTurn(s, now);
      return s;
    case "end":
      if (!isHost) return null;
      s.done = true;
      s.endsAt = 0;
      return s;
  }
  return null;
}

// ---------------------------------------------------------------- views

export interface CipherTeamView { members: { id: string; name: string }[]; spymaster: string; left: number; total: number }
export interface CipherHostView {
  game: "cipher"; kind: "table";
  words: string[];
  wordsEn: string[];
  revealed: (Key | null)[];          // a word's colour, only once it is revealed
  teams: [CipherTeamView, CipherTeamView];
  turn: Team;
  stage: "clue" | "guess";
  clue: { word: string; n: number } | null;
  guessesLeft: number;               // SIZE = no limit
  endsAt: number;
  clues: { team: Team; word: string; n: number }[];
  lastGuess: { cell: number; team: Team } | null;
  winner: Team | null;
  winReason: "words" | "assassin" | null;
  done: boolean;
  key: Key[] | null;                 // the full key: only at the end of the game
}
export interface CipherPlayerView extends Omit<CipherHostView, "kind"> {
  kind: "player";
  me: { id: string; team: Team | null; spymaster: boolean; canClue: boolean; canGuess: boolean };
  rejected: ClueError | null;        // my last clue was refused (spymaster on turn only)
}

function base(s: CipherState): CipherHostView {
  const name = (id: string) => s.players.find((p) => p.id === id)?.name ?? "";
  const team = (t: Team): CipherTeamView => ({
    members: s.teams[t].members.map((id) => ({ id, name: name(id) })), spymaster: s.teams[t].spymaster, left: teamLeft(s, t), total: teamTotal(s, t),
  });
  return {
    game: "cipher", kind: "table",
    words: s.words,
    wordsEn: s.wordsEn,
    revealed: s.key.map((k, i) => (s.revealed[i] ? k : null)),
    teams: [team(0), team(1)],
    turn: s.turn, stage: s.stage, clue: s.clue, guessesLeft: s.guessesLeft, endsAt: s.endsAt,
    clues: s.clues.slice(-8), lastGuess: s.lastGuess,
    winner: s.winner, winReason: s.winReason, done: s.done,
    key: s.done ? s.key : null,
  };
}

export function hostView(s: CipherState): CipherHostView { return base(s); }

export function playerView(s: CipherState, id: string): CipherPlayerView | CipherHostView {
  // Cipher has exactly two teams, so the index is 0 or 1.
  const t = teamIndexOf(s.teams, id) as Team | null;
  if (t === null) return base(s);
  const spymaster = s.teams[t].spymaster === id;
  const onTurn = !s.done && s.turn === t;
  return {
    ...base(s), kind: "player",
    key: spymaster || s.done ? s.key : null,
    me: { id, team: t, spymaster, canClue: onTurn && spymaster && s.stage === "clue", canGuess: onTurn && !spymaster && s.stage === "guess" },
    rejected: spymaster && s.rejected?.team === t ? s.rejected.error : null,
  };
}

export { WORDS, WORDS_EN } from "./words";
