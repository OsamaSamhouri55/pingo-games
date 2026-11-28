import { makeTeams, matchAnswer, unseenFirst, type Rng, type Team } from "@pingo/engine";
import { LISTS, type ListDef, type Text } from "./lists";

export { LISTS };
export type { ListDef, Text };

// Fill the List (عبّي القائمة), PLAN 5.4.
// race: every team types answers at once until the time runs out.
// turns: teams take turns naming one answer; wrong, repeated or timed out = a strike; 3 strikes = out of this list.

export interface FLConfig { mode: "race" | "turns"; teams: number; lists: number; raceSeconds: number; turnSeconds: number }
export const DEFAULT_CONFIG: FLConfig = { mode: "race", teams: 2, lists: 3, raceSeconds: 90, turnSeconds: 15 };

const num = (v: unknown, min: number, max: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : d);

export function parseConfig(raw: unknown): FLConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_CONFIG;
  return {
    mode: r.mode === "turns" ? "turns" : "race",
    teams: num(r.teams, 0, 10, d.teams),
    lists: num(r.lists, 1, 10, d.lists),
    raceSeconds: num(r.raceSeconds, 30, 300, d.raceSeconds),
    turnSeconds: num(r.turnSeconds, 5, 60, d.turnSeconds),
  };
}

export interface FLTeam extends Team { score: number }
export interface Guess { teamId: string; playerId: string; text: string; result: "hit" | "miss" | "repeat"; answer: number | null; overridden: boolean }

export interface FLState {
  config: FLConfig;
  players: { id: string; name: string }[];
  teams: FLTeam[];
  listIds: string[];
  index: number;
  stage: "playing" | "reveal" | "done";
  found: Record<number, string>; // answer index → team id
  strikes: Record<string, number>;
  out: string[];
  turn: number;
  endsAt: number;
  log: Guess[];
  bonusTo: string | null;
}

const LIST_BY_ID: ReadonlyMap<string, ListDef> = new Map(LISTS.map((l) => [l.id, l]));
const GRACE_MS = 1500;          // answers sent just as time runs out still count
const STRIKES_OUT = 3;
const LAST_STANDING_BONUS = 3;

// Key used to remember a list as seen.
export const listKey = (id: string) => "list:" + id;

export type SetupResult = { ok: true; state: FLState } | { ok: false; error: "too_few_players" };

export function setup(players: { id: string; name: string }[], config: FLConfig, rng: Rng, now: number, avoid: ReadonlySet<string> = new Set()): SetupResult {
  if (players.length < 2) return { ok: false, error: "too_few_players" };
  const teams = makeTeams(players.map((p) => p.id), config.teams, rng).map((t) => ({ ...t, score: 0 }));
  if (teams.length < 2) return { ok: false, error: "too_few_players" };
  const listIds = unseenFirst(LISTS, (l) => listKey(l.id), avoid, rng).slice(0, config.lists).map((l) => l.id);
  return {
    ok: true,
    state: {
      config, players, teams, listIds, index: 0, stage: "playing",
      found: {}, strikes: {}, out: [], turn: 0, log: [], bonusTo: null,
      endsAt: now + (config.mode === "race" ? config.raceSeconds : config.turnSeconds) * 1000,
    },
  };
}

const list = (s: FLState) => LIST_BY_ID.get(s.listIds[s.index])!;
const teamOf = (s: FLState, id: string) => s.teams.find((t) => t.members.includes(id)) ?? null;
const teamById = (s: FLState, id: string) => s.teams.find((t) => t.id === id)!;
const allFound = (s: FLState) => Object.keys(s.found).length >= list(s).answers.length;

function strike(s: FLState, teamId: string) {
  s.strikes[teamId] = (s.strikes[teamId] ?? 0) + 1;
  if (s.strikes[teamId] >= STRIKES_OUT && !s.out.includes(teamId)) s.out.push(teamId);
}

// Turns mode: pass to the next team still in; the last team standing gets a bonus and the list ends.
function passTurn(s: FLState, now: number) {
  const left = s.teams.filter((t) => !s.out.includes(t.id));
  if (left.length <= 1) {
    if (left.length === 1) {
      s.bonusTo = left[0].id;
      left[0].score += LAST_STANDING_BONUS;
    }
    s.stage = "reveal";
    return;
  }
  for (let step = 1; step <= s.teams.length; step++) {
    const i = (s.turn + step) % s.teams.length;
    if (!s.out.includes(s.teams[i].id)) { s.turn = i; break; }
  }
  s.endsAt = now + s.config.turnSeconds * 1000;
}

function guess(s: FLState, actor: string, raw: unknown, now: number): boolean {
  const team = teamOf(s, actor);
  if (s.stage !== "playing" || !team || typeof raw !== "string") return false;
  const text = raw.trim().slice(0, 60);
  if (!text || now > s.endsAt + GRACE_MS) return false;
  if (s.config.mode === "turns" && (s.teams[s.turn].id !== team.id || s.out.includes(team.id))) return false;

  const entries = list(s).answers.map((a, index) => ({ index, spellings: [a.ar, a.en, ...(a.aliases ?? [])] }));
  let answer = matchAnswer(text, entries.filter((e) => !(e.index in s.found)));
  let result: Guess["result"] = "miss";
  if (answer >= 0) {
    result = "hit";
    s.found[answer] = team.id;
    team.score += 1;
  } else if ((answer = matchAnswer(text, entries.filter((e) => e.index in s.found))) >= 0) {
    result = "repeat";
  }
  s.log.push({ teamId: team.id, playerId: actor, text, result, answer: answer >= 0 ? answer : null, overridden: false });

  if (allFound(s)) { s.stage = "reveal"; return true; }
  if (s.config.mode === "turns") {
    if (result !== "hit") strike(s, team.id);
    passTurn(s, now);
  }
  return true;
}

export interface Ctx { now: number; rng: Rng }

export function act(state: FLState, actor: string, isHost: boolean, action: string, payload: unknown, ctx: Ctx): FLState | null {
  if (state.stage === "done") return null;
  const s = JSON.parse(JSON.stringify(state)) as FLState;
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  let ok = false;
  switch (action) {
    case "guess":
      ok = guess(s, actor, p.text, ctx.now);
      break;
    case "timeout": // turns: the team on turn ran out of time
      if (!isHost || s.stage !== "playing" || s.config.mode !== "turns") break;
      strike(s, s.teams[s.turn].id);
      passTurn(s, ctx.now);
      ok = true;
      break;
    case "accept": { // host override: a rejected answer was actually right
      const g = typeof p.i === "number" ? s.log[p.i] : undefined;
      if (!isHost || !g || g.result === "hit" || g.overridden) break;
      g.overridden = true;
      teamById(s, g.teamId).score += 1;
      if (s.config.mode === "turns" && (s.strikes[g.teamId] ?? 0) > 0) {
        s.strikes[g.teamId] -= 1;
        s.out = s.out.filter((t) => t !== g.teamId || s.strikes[t] >= STRIKES_OUT);
      }
      ok = true;
      break;
    }
    case "reject": { // host override: an accepted answer was wrong
      const g = typeof p.i === "number" ? s.log[p.i] : undefined;
      if (!isHost || !g || g.result !== "hit" || g.overridden || g.answer === null) break;
      g.overridden = true;
      teamById(s, g.teamId).score -= 1;
      delete s.found[g.answer];
      if (s.stage === "reveal" && !allFound(s) && s.config.mode === "race" && ctx.now < s.endsAt) s.stage = "playing";
      ok = true;
      break;
    }
    case "end": // show the missed answers now
      if (!isHost || s.stage !== "playing") break;
      s.stage = "reveal";
      ok = true;
      break;
    case "next":
      if (!isHost || s.stage !== "reveal") break;
      if (s.index + 1 >= s.listIds.length) {
        s.stage = "done";
      } else {
        s.index += 1;
        s.stage = "playing";
        s.found = {};
        s.strikes = {};
        s.out = [];
        s.log = [];
        s.bonusTo = null;
        s.turn = s.index % s.teams.length; // a different team starts each list
        s.endsAt = ctx.now + (s.config.mode === "race" ? s.config.raceSeconds : s.config.turnSeconds) * 1000;
      }
      ok = true;
      break;
    case "finish":
      if (!isHost) break;
      s.stage = "done";
      ok = true;
      break;
  }
  return ok ? s : null;
}

// ---------------------------------------------------------------- views
// Answers nobody has found yet stay on the server until the list ends.

export interface FLSlot { text: Text; teamId: string | null }

export interface FLHostView {
  game: "fillList"; kind: "table";
  mode: FLConfig["mode"];
  solo: boolean;
  stage: FLState["stage"];
  title: Text;
  index: number;
  total: number;
  slots: (FLSlot | null)[];
  teams: { id: string; members: string[]; colour: number; score: number; strikes: number; out: boolean }[];
  players: { id: string; name: string }[];
  turn: string | null;
  endsAt: number;
  log: (Guess & { i: number })[];
  bonusTo: string | null;
  winners: string[];
}

export interface FLPlayerView extends Omit<FLHostView, "kind"> {
  kind: "player";
  me: { id: string; teamId: string };
  canGuess: boolean;
  lastGuess: Guess | null;
}

export function hostView(s: FLState): FLHostView {
  const l = list(s);
  const showAll = s.stage !== "playing";
  const best = Math.max(...s.teams.map((t) => t.score));
  return {
    game: "fillList", kind: "table",
    mode: s.config.mode,
    solo: s.config.teams === 0,
    stage: s.stage,
    title: l.title,
    index: s.index,
    total: s.listIds.length,
    slots: l.answers.map((a, i) => (i in s.found ? { text: { ar: a.ar, en: a.en }, teamId: s.found[i] } : showAll ? { text: { ar: a.ar, en: a.en }, teamId: null } : null)),
    teams: s.teams.map((t) => ({ id: t.id, members: t.members, colour: t.colour, score: t.score, strikes: s.strikes[t.id] ?? 0, out: s.out.includes(t.id) })),
    players: s.players,
    turn: s.config.mode === "turns" && s.stage === "playing" ? s.teams[s.turn].id : null,
    endsAt: s.endsAt,
    log: s.log.map((g, i) => ({ ...g, i })).slice(-8),
    bonusTo: s.bonusTo,
    winners: s.stage === "done" ? s.teams.filter((t) => t.score === best).map((t) => t.id) : [],
  };
}

export function playerView(s: FLState, id: string): FLPlayerView | FLHostView {
  const base = hostView(s);
  const team = teamOf(s, id);
  if (!team) return base;
  const mine = [...s.log].reverse().find((g) => g.playerId === id) ?? null;
  return {
    ...base,
    kind: "player",
    me: { id, teamId: team.id },
    canGuess: s.stage === "playing" && (s.config.mode === "race" || (s.teams[s.turn].id === team.id && !s.out.includes(team.id))),
    lastGuess: mine,
  };
}
