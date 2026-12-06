import { makeTeams, matchAnswer, unseenFirst, type Rng } from "@pingo/engine";
import { levelOf, WORDS, wordKey, type Word, type WordCategory } from "@pingo/content/charades/words";

export { WORDS };
export type { Word, WordCategory };

// مثّل (charades): two teams. On its turn, one player of the team sees a secret word on their phone and acts it out
// without speaking. The team guesses aloud; the host marks a correct guess (one point). Everyone else never sees the word.

const TEAM_COUNT = 2;
// guessMode: "aloud" = the team shouts guesses and the host marks them; "typed" = the team types guesses on their
// phones and a right one scores at once (the host can still mark or skip).
export type GuessMode = "aloud" | "typed";
export type Level = "easy" | "mixed" | "hard";
export interface CharadesConfig { seconds: number; rounds: number; guessMode?: GuessMode; level?: Level; hint?: boolean }
export const parseConfig = (raw: unknown): CharadesConfig => {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const clamp = (v: unknown, min: number, max: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : d);
  const level: Level = r.level === "easy" || r.level === "hard" ? r.level : "mixed";
  return { seconds: clamp(r.seconds, 30, 180, 60), rounds: clamp(r.rounds, 1, 10, 3), guessMode: r.guessMode === "typed" ? "typed" : "aloud", level, hint: r.hint !== false };
};

export interface CTeam { id: string; name: string; members: string[]; colour: number; score: number }
// Key used to remember a word as seen (shared with drawing, so one word is not used in both games for a player).

export interface CharadesState {
  config: CharadesConfig;
  players: { id: string; name: string }[];
  teams: CTeam[];
  deck: Word[];                 // words not yet used, unseen words first
  used: string[];               // keys of the words played in this game
  turn: number;                 // team index on turn
  actorIndex: number[];         // per team: which member acts next
  current: { word: Word; actor: string; team: number; endsAt: number; hintOpen?: boolean } | null;
  turnsPlayed: number;
  totalTurns: number;           // every team gets this many turns
  done: boolean;
  guesses?: { playerId: string; text: string; correct: boolean }[];   // this turn's typed guesses
  lastGot?: { word: Word; by: string } | null;                       // the last word guessed by typing, and who
}

export type SetupResult = { ok: true; state: CharadesState } | { ok: false; error: "too_few_players" };

export function setup(players: { id: string; name: string }[], config: CharadesConfig, rng: Rng, avoid: ReadonlySet<string> = new Set()): SetupResult {
  if (players.length < TEAM_COUNT) return { ok: false, error: "too_few_players" };
  const teams = makeTeams(players.map((p) => p.id), TEAM_COUNT, rng).map((t, i) => ({ id: t.id, name: `team:${i + 1}`, members: t.members, colour: i, score: 0 }));
  return {
    ok: true,
    state: {
      config, players, teams, deck: ((d) => [...d.filter((w) => w.en === "key"), ...d.filter((w) => w.en !== "key")])(unseenFirst(WORDS.filter((w) => config.level === undefined || config.level === "mixed" || levelOf(w) === config.level), wordKey, avoid, rng)), used: [], turn: 0, actorIndex: teams.map(() => 0),
      current: null, turnsPlayed: 0, totalTurns: config.rounds * TEAM_COUNT, done: false,
    },
  };
}

export interface Ctx { now: number }

// Starts the next turn: the next member of the team on turn acts, with a new word.
export function act(state: CharadesState, actor: string, isHost: boolean, action: string, payload: unknown, ctx: Ctx): CharadesState | null {
  if (state.done) return null;
  const s = JSON.parse(JSON.stringify(state)) as CharadesState;
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  let ok = false;
  switch (action) {
    case "start": {
      if (!isHost || s.current || s.turnsPlayed >= s.totalTurns) break;
      const team = s.teams[s.turn];
      if (!team || s.deck.length === 0) break;
      const word = s.deck.shift()!;
      s.used.push(wordKey(word));
      const actor = team.members[s.actorIndex[s.turn] % team.members.length];
      s.current = { word, actor, team: s.turn, endsAt: ctx.now + s.config.seconds * 1000 };
      s.guesses = [];
      s.lastGot = null;
      ok = true;
      break;
    }
    case "guess": { // typed mode: a member of the acting team (not the actor) types a guess
      const cur = s.current;
      if (s.config.guessMode !== "typed" || !cur || actor === cur.actor || ctx.now > cur.endsAt + 1500) break;
      if (!s.teams[cur.team].members.includes(actor) || typeof p.text !== "string") break;
      const text = p.text.trim().slice(0, 40);
      if (!text) break;
      const correct = matchAnswer(text, [{ index: 0, spellings: [cur.word.ar, cur.word.en] }]) === 0;
      s.guesses = [...(s.guesses ?? []), { playerId: actor, text, correct }];
      if (correct) {
        s.teams[cur.team].score += 1;
        s.lastGot = { word: cur.word, by: actor };
        finishTurn(s);
      }
      ok = true;
      break;
    }
    case "hint": // the big screen reports that half the time has passed; the server checks the clock and opens the hint
      if (!isHost || !s.current || s.config.hint === false || s.current.hintOpen || ctx.now < s.current.endsAt - (s.config.seconds * 1000) / 2 - 1000) break;
      s.current.hintOpen = true;
      ok = true;
      break;
    case "correct": // the team guessed the word
      if (!isHost || !s.current) break;
      s.teams[s.current.team].score += 1;
      ok = finishTurn(s);
      break;
    case "pass": // nobody guessed it in time, or the actor skips the word
      if (!isHost || !s.current) break;
      ok = finishTurn(s);
      break;
    case "end":
      if (!isHost) break;
      s.done = true;
      s.current = null;
      ok = true;
      break;
  }
  void p;
  return ok ? s : null;
}

function finishTurn(s: CharadesState): boolean {
  const team = s.current!.team;
  s.actorIndex[team] += 1;
  s.current = null;
  s.turnsPlayed += 1;
  s.turn = (s.turn + 1) % TEAM_COUNT;
  if (s.turnsPlayed >= s.totalTurns || s.deck.length === 0) s.done = true;
  return true;
}

export interface CharadesHostView {
  game: "charades"; kind: "table";
  teams: { id: string; name: string; members: string[]; colour: number; score: number }[];
  players: { id: string; name: string }[];
  turn: string;
  actor: string | null;         // the acting player's name (the word is never shown)
  endsAt: number;
  turnsLeft: number;
  done: boolean;
  winners: string[];
  guessMode: GuessMode;
  guesses: { name: string; text: string; correct: boolean }[];   // typed guesses this turn (never the word otherwise)
  lastGot: { word: Word; by: string } | null;                    // shown after a typed guess is right
  hintAt: number;                                                // when half the time has passed (0 = no hint)
  hint: string | null;                                           // the hint, once it is open: the word's first letter
}
export interface CharadesPlayerView extends Omit<CharadesHostView, "kind" | "hint"> {
  kind: "player";
  hint: string | null;          // the team's guessers see the hint once it is open
  me: { id: string; teamId: string | null };
  word: Word | null;            // only the acting player sees the word
  canGuess: boolean;
}

const base = (s: CharadesState): CharadesHostView => {
  const best = Math.max(...s.teams.map((t) => t.score));
  return {
    game: "charades", kind: "table",
    teams: s.teams,
    players: s.players,
    turn: s.teams[s.turn].id,
    actor: s.current ? s.players.find((p) => p.id === s.current!.actor)?.name ?? null : null,
    endsAt: s.current?.endsAt ?? 0,
    turnsLeft: Math.max(0, s.totalTurns - s.turnsPlayed),
    done: s.done,
    winners: s.done ? s.teams.filter((t) => t.score === best).map((t) => t.id) : [],
    guessMode: s.config.guessMode ?? "aloud",
    guesses: (s.guesses ?? []).map((g) => ({ name: s.players.find((p) => p.id === g.playerId)?.name ?? "", text: g.text, correct: g.correct })),
    lastGot: s.lastGot ? { word: s.lastGot.word, by: s.players.find((p) => p.id === s.lastGot!.by)?.name ?? "" } : null,
    hintAt: s.current && s.config.hint !== false ? s.current.endsAt - (s.config.seconds * 1000) / 2 : 0,
    hint: s.current?.hintOpen ? s.current.word.ar.charAt(0) : null,
  };
};

export function hostView(s: CharadesState): CharadesHostView { return base(s); }

export function playerView(s: CharadesState, id: string): CharadesPlayerView | CharadesHostView {
  const team = s.teams.find((t) => t.members.includes(id)) ?? null;
  if (!team) return base(s);
  const isActor = !!s.current && s.current.actor === id;
  return {
    ...base(s),
    kind: "player",
    me: { id, teamId: team.id },
    word: isActor ? s.current!.word : null,
    // the hint goes to the team's guessers (not the actor, who has the word) once it is open
    hint: !isActor && s.current?.hintOpen && s.current.team === s.teams.indexOf(team) ? s.current.word.ar.charAt(0) : null,
    canGuess: !!s.current && s.current.team === s.teams.indexOf(team),
  };
}
