import type { Rng } from "@pingo/engine";
import { dealRoles, looksLikeMafia, MAFIA_TEAM, winnerOf, type DealError, type MafiaRole, type RoleCounts, type Winner } from "./roles";

// Mafia with the app as the narrator (PLAN 5.1). The server runs the whole game:
// every phone makes its night choice in secret, the choices are resolved in the plan's order,
// then the day runs discussion → nominations → defence → a secret vote revealed together.
// Pure logic: no DOM, no Cloudflare APIs, randomness only from the seeded RNG.

// ---------------------------------------------------------------- house rules

export interface AppRules {
  discussionMinutes: number;
  defenceSeconds: number;
  revealRoleOnDeath: "none" | "team" | "full";
  silencedCanVote: boolean;
  silenceSameTwice: boolean;          // may Mafia Jack silence the same player two nights in a row?
  queenSelfSave: "never" | "once" | "always" | "alternate";   // alternate: any night except right after she protected herself
  queenSameTargetTwice: boolean;
  sniperBlockedByQueen: boolean;
  jackTrigger: "voted" | "either";    // Citizen Jack: voted out only, or voted out / killed at night
  needSecond: boolean;                // a nominee needs a second nomination
  voteRule: "majority" | "plurality"; // majority = more than half of the living voters
  tieRule: "revote" | "nobody";       // revote once between the tied, then nobody
  deadSeeRoles: boolean;
}

export const DEFAULT_RULES: AppRules = {
  discussionMinutes: 4,
  defenceSeconds: 30,
  revealRoleOnDeath: "none",
  silencedCanVote: false,
  silenceSameTwice: false,
  queenSelfSave: "once",
  queenSameTargetTwice: false,
  sniperBlockedByQueen: false,
  jackTrigger: "either",
  needSecond: true,
  voteRule: "majority",
  tieRule: "revote",
  deadSeeRoles: true,
};

function oneOf<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return (allowed as readonly unknown[]).includes(v) ? (v as T) : fallback;
}
const bool = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);
function num(v: unknown, min: number, max: number, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;
}

// The host's settings come from a browser: never trust them.
export function parseRules(raw: unknown): AppRules {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_RULES;
  return {
    discussionMinutes: num(r.discussionMinutes, 1, 15, d.discussionMinutes),
    defenceSeconds: num(r.defenceSeconds, 10, 120, d.defenceSeconds),
    revealRoleOnDeath: oneOf(r.revealRoleOnDeath, ["none", "team", "full"] as const, d.revealRoleOnDeath),
    silencedCanVote: bool(r.silencedCanVote, d.silencedCanVote),
    silenceSameTwice: bool(r.silenceSameTwice, d.silenceSameTwice),
    queenSelfSave: oneOf(r.queenSelfSave, ["never", "once", "always", "alternate"] as const, d.queenSelfSave),
    queenSameTargetTwice: bool(r.queenSameTargetTwice, d.queenSameTargetTwice),
    sniperBlockedByQueen: bool(r.sniperBlockedByQueen, d.sniperBlockedByQueen),
    jackTrigger: oneOf(r.jackTrigger, ["voted", "either"] as const, d.jackTrigger),
    needSecond: bool(r.needSecond, d.needSecond),
    voteRule: oneOf(r.voteRule, ["majority", "plurality"] as const, d.voteRule),
    tieRule: oneOf(r.tieRule, ["revote", "nobody"] as const, d.tieRule),
    deadSeeRoles: bool(r.deadSeeRoles, d.deadSeeRoles),
  };
}

// ---------------------------------------------------------------- state

export type Phase = "night" | "revenge" | "day" | "nominate" | "defence" | "vote" | "result" | "ended";

export interface NightChoice { target: string | null; silence: string | null; confirmed: boolean }
export interface Check { round: number; targetId: string; mafia: boolean }

export interface VoteResult {
  tally: { id: string; voters: string[] }[];
  skipped: string[];
  eliminated: string | null;
  reason: "eliminated" | "tie" | "no_majority" | "no_votes" | "no_nominees";
  revenge: string[]; // taken out by a Citizen Jack after the vote
}

export interface AppPlayer { id: string; name: string }

export interface AppState {
  mode: "app";
  rules: AppRules;
  players: AppPlayer[];
  roles: Record<string, MafiaRole>;
  alive: Record<string, boolean>;
  phase: Phase;
  round: number;
  night: Record<string, NightChoice>;
  lastProtect: Record<string, string | null>;
  lastSilence: Record<string, string | null>;
  selfSaves: Record<string, number>;
  bulletUsed: Record<string, boolean>;
  checks: Record<string, Check[]>;
  silenced: string[];
  nightDeaths: string[];
  revenge: { pending: string[]; after: "day" | "result" } | null;
  dayEndsAt: number;
  nominations: Record<string, string>; // nominator → nominee
  defence: { candidates: string[]; index: number; endsAt: number } | null;
  vote: { candidates: string[]; votes: Record<string, string>; revote: boolean } | null; // vote = nominee id or "skip"
  result: VoteResult | null;
  winner: Winner;
}

export type SetupResult = { ok: true; state: AppState } | { ok: false; error: DealError };

// Object input (ARCH-018): the same argument shape for every game.
export interface AutoSetupInput { players: AppPlayer[]; counts: RoleCounts; rules: AppRules; rng: Rng }

export function setup({ players, counts, rules, rng }: AutoSetupInput): SetupResult {
  const dealt = dealRoles(players.map((p) => p.id), counts, rng);
  if (!dealt.ok) return dealt;
  return {
    ok: true,
    state: {
      mode: "app", rules, players, roles: dealt.roles,
      alive: Object.fromEntries(players.map((p) => [p.id, true])),
      phase: "night", round: 1, night: {},
      lastProtect: {}, lastSilence: {}, selfSaves: {}, bulletUsed: {}, checks: {},
      silenced: [], nightDeaths: [], revenge: null, dayEndsAt: 0,
      nominations: {}, defence: null, vote: null, result: null, winner: null,
    },
  };
}

const ids = (s: AppState) => s.players.map((p) => p.id);
const living = (s: AppState) => ids(s).filter((id) => s.alive[id]);
const canVote = (s: AppState, id: string) => !!s.alive[id] && (s.rules.silencedCanVote || !s.silenced.includes(id));
const eligibleVoters = (s: AppState) => living(s).filter((id) => canVote(s, id));

// ---------------------------------------------------------------- night

export type PromptKind = "kill" | "silence" | "protect" | "check" | "shoot";
export interface Prompt { field: "target" | "silence"; kind: PromptKind; options: string[]; optional: boolean }

// What each living player chooses at night. Players with no night action (citizens, Citizen Jack,
// a Sniper whose bullet is used) get no prompt: their phone shows their role and a Ready button.
export function nightPrompts(s: AppState, id: string): Prompt[] {
  if (!s.alive[id]) return [];
  const others = living(s).filter((x) => x !== id);
  const nonMafia = others.filter((x) => !MAFIA_TEAM.has(s.roles[x]));
  const prompt = (field: Prompt["field"], kind: PromptKind, options: string[], optional = false): Prompt =>
    ({ field, kind, options, optional: optional || options.length === 0 });
  switch (s.roles[id]) {
    case "mafia":
    case "secretMafia":
      return [prompt("target", "kill", nonMafia)];
    case "mafiaJack":
      return [
        prompt("silence", "silence", others.filter((x) => s.rules.silenceSameTwice || x !== s.lastSilence[id])),
        prompt("target", "kill", nonMafia),
      ];
    case "queen": {
      const selfOk = s.rules.queenSelfSave === "always"
        || (s.rules.queenSelfSave === "once" && (s.selfSaves[id] ?? 0) < 1)
        || (s.rules.queenSelfSave === "alternate" && s.lastProtect[id] !== id);
      const options = living(s).filter((x) => (x !== id || selfOk) && (s.rules.queenSameTargetTwice || x !== s.lastProtect[id]));
      return [prompt("target", "protect", options)];
    }
    case "sheikh":
      return [prompt("target", "check", others)];
    case "sniper":
      return s.bulletUsed[id] ? [] : [prompt("target", "shoot", others, true)];
    default:
      return [];
  }
}

function nightAction(s: AppState, actor: string, payload: unknown): boolean {
  if (s.phase !== "night" || !s.alive[actor]) return false;
  const current = s.night[actor] ?? { target: null, silence: null, confirmed: false };
  if (current.confirmed) return false;
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const next: NightChoice = { ...current };
  const prompts = nightPrompts(s, actor);
  for (const pr of prompts) {
    const v = p[pr.field];
    if (v === undefined) continue;
    if (v === null) { next[pr.field] = null; continue; }
    if (typeof v !== "string" || !pr.options.includes(v)) return false;
    next[pr.field] = v;
  }
  if (p.confirm === true) {
    if (prompts.some((pr) => !pr.optional && !next[pr.field])) return false;
    next.confirmed = true;
  }
  s.night[actor] = next;
  return true;
}

// Night order (PLAN 5.1). Choices are simultaneous: a player who dies tonight still acted tonight.
function resolveNight(s: AppState, rng: Rng, now: number) {
  const awake = living(s);
  const chosen = (id: string) => (s.night[id]?.confirmed ? s.night[id] : null);

  // 1. Mafia Jack (ولد المافيا) silences a player for the next day.
  const silenced: string[] = [];
  for (const id of awake) {
    if (s.roles[id] !== "mafiaJack") continue;
    const t = chosen(id)?.silence ?? null;
    s.lastSilence[id] = t;
    if (t) silenced.push(t);
  }

  // 2. The Mafia team's kill: most votes. A tie is broken at random rather than by a second vote,
  //    because a revote would make only the Mafia phones light up and give them away.
  const votes = new Map<string, number>();
  for (const id of awake) {
    if (!MAFIA_TEAM.has(s.roles[id])) continue;
    const t = chosen(id)?.target;
    if (t) votes.set(t, (votes.get(t) ?? 0) + 1);
  }
  let kill: string | null = null;
  if (votes.size) {
    const top = Math.max(...votes.values());
    const leaders = [...votes].filter(([, n]) => n === top).map(([id]) => id).sort();
    kill = leaders[leaders.length === 1 ? 0 : rng.int(leaders.length)];
  }

  // 3. The Queen (البنت) protects.
  const protectedIds = new Set<string>();
  for (const id of awake) {
    if (s.roles[id] !== "queen") continue;
    const t = chosen(id)?.target ?? null;
    s.lastProtect[id] = t;
    if (!t) continue;
    protectedIds.add(t);
    if (t === id) s.selfSaves[id] = (s.selfSaves[id] ?? 0) + 1;
  }

  // 4. The Sheikh checks; only the Sheikh's phone learns the answer.
  for (const id of awake) {
    if (s.roles[id] !== "sheikh") continue;
    const t = chosen(id)?.target;
    if (t) (s.checks[id] ??= []).push({ round: s.round, targetId: t, mafia: looksLikeMafia(s.roles[t]) });
  }

  // 5–6. Resolve: protection blocks the kill; the Sniper's one bullet.
  const deaths = new Set<string>();
  if (kill && !protectedIds.has(kill)) deaths.add(kill);
  for (const id of awake) {
    if (s.roles[id] !== "sniper" || s.bulletUsed[id]) continue;
    const t = chosen(id)?.target;
    if (!t) continue;
    s.bulletUsed[id] = true;
    if (s.rules.sniperBlockedByQueen && protectedIds.has(t)) continue; // the Queen stops the bullet completely
    deaths.add(t);
    if (!MAFIA_TEAM.has(s.roles[t])) deaths.add(id); // shot a citizen: both die
  }

  for (const id of deaths) s.alive[id] = false;
  s.nightDeaths = [...deaths];
  s.silenced = silenced;
  s.night = {};

  // A Citizen Jack who died tonight takes someone with him before dawn.
  const jacks = s.nightDeaths.filter((id) => s.roles[id] === "citizenJack" && s.rules.jackTrigger === "either");
  if (jacks.length) {
    s.phase = "revenge";
    s.revenge = { pending: jacks, after: "day" };
    return;
  }
  startDay(s, now);
}

function checkWin(s: AppState): boolean {
  const w = winnerOf(ids(s), s.roles, s.alive);
  if (!w) return false;
  s.winner = w;
  s.phase = "ended";
  s.revenge = null;
  return true;
}

function startDay(s: AppState, now: number) {
  if (checkWin(s)) return;
  s.phase = "day";
  s.silenced = s.silenced.filter((id) => s.alive[id]);
  s.dayEndsAt = now + s.rules.discussionMinutes * 60_000;
  s.nominations = {};
  s.defence = null;
  s.vote = null;
  s.result = null;
}

function startNight(s: AppState) {
  s.round += 1;
  s.phase = "night";
  s.night = {};
  s.silenced = [];
  s.nightDeaths = [];
  s.nominations = {};
  s.defence = null;
  s.vote = null;
  s.result = null;
  s.revenge = null;
}

// ---------------------------------------------------------------- Citizen Jack (ولد المواطنين)

function takeRevenge(s: AppState, target: string | null, now: number) {
  const r = s.revenge;
  if (!r) return;
  const jack = r.pending.shift();
  if (jack && target) {
    s.alive[target] = false;
    if (r.after === "day") s.nightDeaths.push(target);
    else s.result?.revenge.push(target);
    if (s.roles[target] === "citizenJack" && s.rules.jackTrigger === "either") r.pending.push(target);
  }
  if (r.pending.length) return;
  s.revenge = null;
  if (r.after === "day") startDay(s, now); // startDay checks the win first
  else if (!checkWin(s)) s.phase = "result";
}

function revengeAction(s: AppState, actor: string, payload: unknown, now: number): boolean {
  if (s.phase !== "revenge" || s.revenge?.pending[0] !== actor) return false;
  const t = (payload as { target?: unknown } | null)?.target;
  if (typeof t !== "string" || !s.alive[t] || t === actor) return false;
  takeRevenge(s, t, now);
  return true;
}

// ---------------------------------------------------------------- day

function nominateAction(s: AppState, actor: string, payload: unknown): boolean {
  if (s.phase !== "nominate" || !canVote(s, actor)) return false;
  const t = (payload as { target?: unknown } | null)?.target;
  if (t === null) { delete s.nominations[actor]; return true; }
  if (typeof t !== "string" || !s.alive[t] || t === actor) return false;
  s.nominations[actor] = t;
  return true;
}

function candidatesOf(s: AppState): string[] {
  const count = new Map<string, number>();
  for (const t of Object.values(s.nominations)) if (s.alive[t]) count.set(t, (count.get(t) ?? 0) + 1);
  const need = s.rules.needSecond ? 2 : 1;
  return ids(s).filter((id) => (count.get(id) ?? 0) >= need);
}

function voteAction(s: AppState, actor: string, payload: unknown): boolean {
  if (s.phase !== "vote" || !s.vote || !canVote(s, actor) || s.vote.votes[actor]) return false;
  const t = (payload as { target?: unknown } | null)?.target;
  if (t !== "skip" && (typeof t !== "string" || !s.vote.candidates.includes(t))) return false;
  s.vote.votes[actor] = t;
  if (eligibleVoters(s).every((id) => s.vote?.votes[id])) resolveVote(s);
  return true;
}

// Votes are secret until everyone has voted, then revealed together.
function resolveVote(s: AppState) {
  const v = s.vote;
  if (!v) return;
  const entries = Object.entries(v.votes);
  const tally = v.candidates.map((id) => ({ id, voters: entries.filter(([, t]) => t === id).map(([voter]) => voter) }));
  const skipped = entries.filter(([, t]) => t === "skip").map(([voter]) => voter);
  const top = Math.max(0, ...tally.map((x) => x.voters.length));
  const leaders = tally.filter((x) => top > 0 && x.voters.length === top).map((x) => x.id);
  const voters = eligibleVoters(s).length;
  const finish = (reason: VoteResult["reason"], eliminated: string | null = null) => {
    s.result = { tally, skipped, eliminated, reason, revenge: [] };
    s.vote = null;
    s.phase = "result";
  };

  if (top === 0) return finish("no_votes");
  if (leaders.length > 1) {
    if (s.rules.tieRule === "revote" && !v.revote) {
      s.result = { tally, skipped, eliminated: null, reason: "tie", revenge: [] };
      s.vote = { candidates: leaders, votes: {}, revote: true };
      return;
    }
    return finish("tie");
  }
  if (s.rules.voteRule === "majority" && top * 2 <= voters) return finish("no_majority");

  const out = leaders[0];
  s.alive[out] = false;
  finish("eliminated", out);
  if (s.roles[out] === "citizenJack") { // voted out always triggers (both trigger settings include it)
    s.phase = "revenge";
    s.revenge = { pending: [out], after: "result" };
    return;
  }
  checkWin(s);
}

// The host (the TV) moves the game on, and can skip anyone the table is stuck waiting for.
function advance(s: AppState, rng: Rng, now: number): boolean {
  switch (s.phase) {
    case "night":
      resolveNight(s, rng, now); // unconfirmed choices count as no action
      return true;
    case "revenge":
      takeRevenge(s, null, now);
      return true;
    case "day":
      s.phase = "nominate";
      s.nominations = {};
      return true;
    case "nominate": {
      const candidates = candidatesOf(s);
      if (!candidates.length) {
        s.result = { tally: [], skipped: [], eliminated: null, reason: "no_nominees", revenge: [] };
        s.phase = "result";
        return true;
      }
      s.defence = { candidates, index: 0, endsAt: now + s.rules.defenceSeconds * 1000 };
      s.phase = "defence";
      return true;
    }
    case "defence": {
      const d = s.defence;
      if (!d) return false;
      if (d.index + 1 < d.candidates.length) {
        d.index += 1;
        d.endsAt = now + s.rules.defenceSeconds * 1000;
        return true;
      }
      s.vote = { candidates: d.candidates, votes: {}, revote: false };
      s.defence = null;
      s.result = null;
      s.phase = "vote";
      return true;
    }
    case "vote":
      resolveVote(s);
      return true;
    case "result":
      startNight(s);
      return true;
    default:
      return false;
  }
}

export interface Ctx { now: number; rng: Rng }

export interface AutoActInput extends Ctx { state: AppState; actorId: string; isHost: boolean; action: string; payload: unknown }

export function act({ state, actorId: actor, isHost, action, payload, ...ctx }: AutoActInput): AppState | null {
  if (state.phase === "ended") return null;
  const s = JSON.parse(JSON.stringify(state)) as AppState;
  let ok = false;
  switch (action) {
    case "night":
      ok = nightAction(s, actor, payload);
      if (ok && living(s).every((id) => s.night[id]?.confirmed)) resolveNight(s, ctx.rng, ctx.now);
      break;
    case "revenge":
      ok = revengeAction(s, actor, payload, ctx.now);
      break;
    case "nominate":
      ok = nominateAction(s, actor, payload);
      break;
    case "vote":
      ok = voteAction(s, actor, payload);
      break;
    case "advance":
      ok = isHost && advance(s, ctx.rng, ctx.now);
      break;
    case "extend":
      ok = isHost && s.phase === "day";
      if (ok) s.dayEndsAt = Math.max(s.dayEndsAt, ctx.now) + 60_000;
      break;
    case "end": // host stops the game early: everyone sees the roles
      ok = isHost;
      if (ok) { s.phase = "ended"; s.revenge = null; }
      break;
  }
  return ok ? s : null;
}

// ---------------------------------------------------------------- views
// Built per connection: hidden information only reaches a phone allowed to see it.

export interface AppPublicPlayer {
  id: string; name: string; alive: boolean; silenced: boolean;
  role?: MafiaRole;               // only when the rules reveal it, or after the game
  team?: "mafia" | "citizens";    // revealRoleOnDeath = "team"
}

export interface AppHostView {
  game: "mafiaApp"; kind: "table";
  phase: Phase; round: number;
  players: AppPublicPlayer[];
  ready: { done: number; total: number } | null;
  nightDeaths: string[];
  dayEndsAt: number;
  nominations: { id: string; by: string[] }[];
  needSecond: boolean;
  defence: { id: string; index: number; total: number; endsAt: number } | null;
  vote: { candidates: string[]; revote: boolean } | null;
  result: VoteResult | null;
  revengeBy: string | null;
  winner: Winner;
}

export interface AppPlayerView extends Omit<AppHostView, "kind"> {
  kind: "player";
  me: { id: string; role: MafiaRole; alive: boolean; silenced: boolean; canVote: boolean };
  teammates: { id: string; role: MafiaRole }[];
  night: { prompts: Prompt[]; choice: NightChoice | null; teamPicks: { id: string; target: string | null; confirmed: boolean }[] } | null;
  checks: Check[];
  bulletUsed: boolean | null;
  revenge: { options: string[] } | null;
  myNomination: string | null;
  myVote: string | null;
}

const DAY_PHASES: Phase[] = ["day", "nominate", "defence", "vote", "result"];

// While a Citizen Jack who died in the night takes someone, everyone else still sees the night,
// and nobody learns who died until dawn.
const nightRevenge = (s: AppState) => s.phase === "revenge" && s.revenge?.after === "day";
const dayRevenge = (s: AppState) => s.phase === "revenge" && s.revenge?.after === "result";
const shownPhase = (s: AppState): Phase => (nightRevenge(s) ? "night" : s.phase);
const shownAlive = (s: AppState, id: string) => !!s.alive[id] || (nightRevenge(s) && s.nightDeaths.includes(id));

function publicPlayers(s: AppState, revealAll: boolean): AppPublicPlayer[] {
  const showSilence = DAY_PHASES.includes(shownPhase(s)) || dayRevenge(s);
  return s.players.map((p) => {
    const alive = shownAlive(s, p.id);
    const role = s.roles[p.id];
    const base: AppPublicPlayer = { id: p.id, name: p.name, alive, silenced: showSilence && alive && s.silenced.includes(p.id) };
    if (revealAll || s.phase === "ended") return { ...base, role };
    if (!alive && s.rules.revealRoleOnDeath === "full") return { ...base, role };
    if (!alive && s.rules.revealRoleOnDeath === "team") return { ...base, team: MAFIA_TEAM.has(role) ? "mafia" : "citizens" };
    return base;
  });
}

export function hostView(s: AppState): AppHostView {
  const phase = shownPhase(s);
  const total = s.players.filter((p) => shownAlive(s, p.id)).length;
  let ready: AppHostView["ready"] = null;
  if (phase === "night") {
    ready = nightRevenge(s) ? { done: total, total } : { done: living(s).filter((id) => s.night[id]?.confirmed).length, total };
  }
  if (phase === "vote" && s.vote) ready = { done: Object.keys(s.vote.votes).length, total: eligibleVoters(s).length };
  const byNominee = new Map<string, string[]>();
  for (const [by, target] of Object.entries(s.nominations)) byNominee.set(target, [...(byNominee.get(target) ?? []), by]);
  const afterDawn = DAY_PHASES.includes(phase) || dayRevenge(s) || phase === "ended";
  return {
    game: "mafiaApp", kind: "table",
    phase, round: s.round,
    players: publicPlayers(s, false),
    ready,
    nightDeaths: afterDawn ? s.nightDeaths : [],
    dayEndsAt: s.dayEndsAt,
    nominations: phase === "nominate" ? [...byNominee].map(([id, by]) => ({ id, by })) : [],
    needSecond: s.rules.needSecond,
    defence: phase === "defence" && s.defence
      ? { id: s.defence.candidates[s.defence.index], index: s.defence.index, total: s.defence.candidates.length, endsAt: s.defence.endsAt }
      : null,
    vote: phase === "vote" && s.vote ? { candidates: s.vote.candidates, revote: s.vote.revote } : null,
    result: phase === "result" || phase === "vote" || phase === "ended" || dayRevenge(s) ? s.result : null,
    revengeBy: dayRevenge(s) ? s.revenge?.pending[0] ?? null : null,
    winner: s.phase === "ended" ? s.winner : null,
  };
}

export function playerView(s: AppState, id: string): AppPlayerView | AppHostView {
  const role = s.roles[id];
  if (!role) return hostView(s); // joined after the deal: watch only
  const base = hostView(s);
  const myRevenge = s.phase === "revenge" && s.revenge?.pending[0] === id;
  const alive = myRevenge ? false : shownAlive(s, id);
  const seeAll = s.phase === "ended" || (!alive && s.rules.deadSeeRoles);
  const onMafia = MAFIA_TEAM.has(role);

  let night: AppPlayerView["night"] = null;
  if (base.phase === "night" && alive) {
    night = nightRevenge(s)
      ? { prompts: [], choice: { target: null, silence: null, confirmed: true }, teamPicks: [] }
      : {
          prompts: nightPrompts(s, id),
          choice: s.night[id] ?? null,
          teamPicks: onMafia
            ? living(s).filter((x) => x !== id && MAFIA_TEAM.has(s.roles[x]))
                .map((x) => ({ id: x, target: s.night[x]?.target ?? null, confirmed: !!s.night[x]?.confirmed }))
            : [],
        };
  }

  return {
    ...base,
    kind: "player",
    players: publicPlayers(s, seeAll),
    me: { id, role, alive, silenced: !!base.players.find((p) => p.id === id)?.silenced, canVote: canVote(s, id) },
    teammates: onMafia
      ? s.players.filter((p) => p.id !== id && MAFIA_TEAM.has(s.roles[p.id])).map((p) => ({ id: p.id, role: s.roles[p.id] }))
      : [],
    night,
    checks: role === "sheikh" ? s.checks[id] ?? [] : [],
    bulletUsed: role === "sniper" ? !!s.bulletUsed[id] : null,
    revenge: myRevenge ? { options: living(s).filter((x) => x !== id) } : null,
    myNomination: s.nominations[id] ?? null,
    myVote: s.vote?.votes[id] ?? null,
  };
}
