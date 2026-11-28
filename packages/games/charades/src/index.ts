import { makeTeams, unseenFirst, type Rng } from "@pingo/engine";
import { WORDS, type Word, type WordCategory } from "./words";

export { WORDS };
export type { Word, WordCategory };

// مثّل (charades): two teams. On its turn, one player of the team sees a secret word on their phone and acts it out
// without speaking. The team guesses aloud; the host marks a correct guess (one point). Everyone else never sees the word.

export const TEAM_COUNT = 2;
export interface CharadesConfig { seconds: number; rounds: number }
export const parseConfig = (raw: unknown): CharadesConfig => {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const clamp = (v: unknown, min: number, max: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : d);
  return { seconds: clamp(r.seconds, 30, 180, 60), rounds: clamp(r.rounds, 1, 10, 3) };
};

export interface CTeam { id: string; name: string; members: string[]; colour: number; score: number }
// Key used to remember a word as seen (shared with drawing, so one word is not used in both games for a player).
export const wordKey = (w: Word) => "word:" + w.en;

export interface CharadesState {
  config: CharadesConfig;
  players: { id: string; name: string }[];
  teams: CTeam[];
  deck: Word[];                 // words not yet used, unseen words first
  used: string[];               // keys of the words played in this game
  turn: number;                 // team index on turn
  actorIndex: number[];         // per team: which member acts next
  current: { word: Word; actor: string; team: number; endsAt: number } | null;
  turnsPlayed: number;
  totalTurns: number;           // every team gets this many turns
  done: boolean;
}

export type SetupResult = { ok: true; state: CharadesState } | { ok: false; error: "too_few_players" };

export function setup(players: { id: string; name: string }[], config: CharadesConfig, rng: Rng, avoid: ReadonlySet<string> = new Set()): SetupResult {
  if (players.length < TEAM_COUNT) return { ok: false, error: "too_few_players" };
  const teams = makeTeams(players.map((p) => p.id), TEAM_COUNT, rng).map((t, i) => ({ id: t.id, name: `الفريق ${i + 1}`, members: t.members, colour: i, score: 0 }));
  return {
    ok: true,
    state: {
      config, players, teams, deck: unseenFirst(WORDS, wordKey, avoid, rng), used: [], turn: 0, actorIndex: teams.map(() => 0),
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
      ok = true;
      break;
    }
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
}
export interface CharadesPlayerView extends Omit<CharadesHostView, "kind"> {
  kind: "player";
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
    canGuess: !!s.current && s.current.team === s.teams.indexOf(team),
  };
}
