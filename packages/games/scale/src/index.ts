import { makeTeams, type Rng } from "@pingo/engine";
import { SPECTRA, type Spectrum } from "./spectra";

// المقياس (The Scale), an original spectrum game. Each round a player (the giver) sees a secret target on a line
// between two opposite words, and says a clue out loud. Both teams place a marker on the line from their phones.
// The closer a team's marker is to the target, the more points it scores. The target is shown only to the giver until the reveal.

export const MIN_PLAYERS = 3;
export const MAX_ROUNDS = 10;
// teams: 0 = every player plays alone (the design default); 2 = two teams.
// seconds: the time to place the markers (30, 45 or 60). hint: after a third of the time, the third the target is in.
export interface ScaleConfig { rounds: number; seconds: number; hint: boolean; teams: 0 | 2 }
export const SCALE_SECONDS = [30, 45, 60] as const;
export const parseConfig = (raw: unknown): ScaleConfig => {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const n = typeof r.rounds === "number" && Number.isFinite(r.rounds) ? Math.round(r.rounds) : 4;
  const secs = typeof r.seconds === "number" && (SCALE_SECONDS as readonly number[]).includes(r.seconds) ? r.seconds : 45;
  return { rounds: Math.min(MAX_ROUNDS, Math.max(1, n)), seconds: secs, hint: r.hint !== false, teams: r.teams === 2 ? 2 : 0 };
};

// Points for a marker this far from the target (0..100 scale).
export function pointsFor(distance: number): number {
  if (distance <= 2) return 4;
  if (distance <= 6) return 3;
  if (distance <= 12) return 2;
  return 0;
}

export type Stage = "clue" | "guess" | "scored";
export interface ScaleTeam { id: string; name: string; members: string[]; colour: number; score: number }
export interface ScaleRound {
  giverId: string;
  spectrum: Spectrum;
  target: number;                       // 0..100, secret until the reveal
  guesses: Record<string, { playerId: string; position: number }>;  // per team id
  points: Record<string, number>;       // per team id, set at the reveal
  stage: Stage;
  endsAt?: number;                      // when the markers' time runs out (0 / missing = no timer)
  hintOpen?: boolean;                   // the hint (the third the target is in) is open
}
export interface ScaleState {
  config: ScaleConfig;
  players: { id: string; name: string }[];
  teams: ScaleTeam[];
  rounds: ScaleRound[];
  round: number;                        // index of the current round
  done: boolean;
}

export type SetupResult = { ok: true; state: ScaleState } | { ok: false; error: "too_few_players" | "too_many_rounds" };

export function setup(players: { id: string; name: string }[], config: ScaleConfig, rng: Rng): SetupResult {
  if (players.length < MIN_PLAYERS) return { ok: false, error: "too_few_players" };
  if (config.rounds > SPECTRA.length) return { ok: false, error: "too_many_rounds" };
  // teams: two teams, or (0) each player alone, named after the player
  const byId = new Map(players.map((p) => [p.id, p.name]));
  const teams = makeTeams(players.map((p) => p.id), config.teams, rng).map((t, i) => ({
    id: t.id,
    name: config.teams === 2 ? `الفريق ${i + 1}` : byId.get(t.members[0]) ?? "",
    members: t.members, colour: i % 10, score: 0,
  }));
  if (teams.length < 2) return { ok: false, error: "too_few_players" };
  const order = rng.shuffle(players.map((p) => p.id));
  const spectra = rng.shuffle(SPECTRA);
  const rounds: ScaleRound[] = Array.from({ length: config.rounds }, (_, i) => ({
    giverId: order[i % order.length],
    spectrum: spectra[i],
    target: 5 + rng.int(91),            // 5..95 so the edges are never the answer
    guesses: {},
    points: {},
    stage: "clue" as Stage,
  }));
  return { ok: true, state: { config, players, teams, rounds, round: 0, done: false } };
}

export interface Ctx { now: number }

const cur = (s: ScaleState) => s.rounds[s.round];
const isInt = (x: unknown): x is number => typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= 100;

// Points for each team, set when the round is revealed (a team that placed no marker scores nothing).
function reveal(s: ScaleState, r: ScaleRound) {
  r.stage = "scored";
  for (const t of s.teams) {
    const g = r.guesses[t.id];
    r.points[t.id] = g ? pointsFor(Math.abs(g.position - r.target)) : 0;
    t.score += r.points[t.id];
  }
}

// The third of the line the target is in: the hint for everyone guessing.
export const thirdOf = (target: number): "left" | "middle" | "right" => (target < 34 ? "left" : target < 67 ? "middle" : "right");

export function act(state: ScaleState, actor: string, isHost: boolean, action: string, payload: unknown, ctx: Ctx): ScaleState | null {
  if (state.done) return null;
  const s = JSON.parse(JSON.stringify(state)) as ScaleState;
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const r = cur(s);
  let ok = false;
  switch (action) {
    case "clue": // the giver has said the clue out loud; the teams may now guess, against the clock
      if (!(actor === r.giverId || isHost) || r.stage !== "clue") break;
      r.stage = "guess";
      r.endsAt = s.config.seconds > 0 ? ctx.now + s.config.seconds * 1000 : 0;
      ok = true;
      break;
    case "hint": // the big screen reports that a third of the time has passed; the server checks the clock
      if (!isHost || r.stage !== "guess" || !s.config.hint || r.hintOpen || !r.endsAt) break;
      if (ctx.now < r.endsAt - (s.config.seconds * 1000 * 2) / 3 - 1000) break;
      r.hintOpen = true;
      ok = true;
      break;
    case "timeout": // the time ran out: the markers placed so far are scored
      if (!isHost || r.stage !== "guess" || !r.endsAt || ctx.now < r.endsAt - 1000) break;
      reveal(s, r);
      ok = true;
      break;
    case "guess": { // a member of a team places (or moves) the team's marker; the giver never guesses
      const team = s.teams.find((t) => t.members.includes(actor));
      if (!team || actor === r.giverId || r.stage !== "guess" || !isInt(p.position)) break;
      r.guesses[team.id] = { playerId: actor, position: p.position };
      ok = true;
      break;
    }
    case "reveal": // the host reveals the target and scores each team
      if (!isHost || r.stage !== "guess") break;
      reveal(s, r);
      ok = true;
      break;
    case "next": // the host moves to the next round, or ends the game after the last one
      if (!isHost || r.stage !== "scored") break;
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

export interface ScaleHostView {
  game: "scale"; kind: "table";
  teams: { id: string; name: string; members: string[]; colour: number; score: number }[];
  players: { id: string; name: string }[];
  round: number;
  rounds: number;
  stage: Stage;
  giverName: string;
  spectrum: Spectrum | null;
  submitted: string[];                  // team ids that have placed a marker (positions stay hidden)
  reveal: { target: number; marks: { teamId: string; position: number; points: number }[] } | null;
  done: boolean;
  winners: string[];
  endsAt: number;                       // the markers' time runs out at (0 = no timer)
  hintAt: number;                       // when a third of the time has passed (0 = no hint)
  hint: "left" | "middle" | "right" | null;   // the third the target is in, once the hint is open
}
export interface ScalePlayerView extends Omit<ScaleHostView, "kind"> {
  kind: "player";
  me: { id: string; teamId: string | null; isGiver: boolean; myGuess: number | null; target: number | null };
}

function base(s: ScaleState): ScaleHostView {
  const best = Math.max(...s.teams.map((t) => t.score));
  const r = s.done ? null : cur(s);
  const giver = r ? s.players.find((p) => p.id === r.giverId) : null;
  return {
    game: "scale", kind: "table",
    teams: s.teams,
    players: s.players,
    round: Math.min(s.round + 1, s.rounds.length),
    rounds: s.rounds.length,
    stage: r ? r.stage : "scored",
    giverName: giver ? giver.name : "",
    spectrum: r ? r.spectrum : null,
    submitted: r ? Object.keys(r.guesses) : [],
    reveal: r && r.stage === "scored"
      ? { target: r.target, marks: s.teams.flatMap((t) => (r.guesses[t.id] ? [{ teamId: t.id, position: r.guesses[t.id].position, points: r.points[t.id] ?? 0 }] : [])) }
      : null,
    done: s.done,
    winners: s.done ? s.teams.filter((t) => t.score === best).map((t) => t.id) : [],
    endsAt: r?.endsAt ?? 0,
    hintAt: r && r.stage === "guess" && r.endsAt && s.config.hint ? r.endsAt - (s.config.seconds * 1000 * 2) / 3 : 0,
    hint: r && r.stage === "guess" && r.hintOpen ? thirdOf(r.target) : null,
  };
}

export function hostView(s: ScaleState): ScaleHostView { return base(s); }

// Only the giver of the current round sees the target, and only until the reveal shows it to everyone.
export function playerView(s: ScaleState, id: string): ScalePlayerView | ScaleHostView {
  const team = s.teams.find((t) => t.members.includes(id));
  const r = s.done ? null : cur(s);
  const isGiver = !!r && r.giverId === id;
  const mine = r && team ? r.guesses[team.id] : undefined;
  const myGuess = r && team && mine && mine.playerId === id ? mine.position : null;
  const target = r && isGiver ? r.target : null;
  return { ...base(s), kind: "player", me: { id, teamId: team ? team.id : null, isGiver, myGuess, target } };
}
