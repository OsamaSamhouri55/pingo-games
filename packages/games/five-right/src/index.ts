import { makeTeams, matchAnswer, unseenFirst, type Rng } from "@pingo/engine";
import { PROMPTS, type Prompt } from "./prompts";

// خمسة صح (five right): a prompt appears; teams type as many correct answers as they can in the time.
// Each new correct answer scores one point for the team; repeats and misses score nothing.

// Key used to remember a prompt as seen.
export const promptKey = (p: Prompt) => "prompt:" + p.en;

export interface FiveConfig { teams: number; prompts: number; seconds: number }
export const parseConfig = (raw: unknown): FiveConfig => {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const clamp = (v: unknown, min: number, max: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : d);
  return { teams: clamp(r.teams, 2, 6, 2), prompts: clamp(r.prompts, 1, PROMPTS.length, 3), seconds: clamp(r.seconds, 30, 180, 60) };
};

export interface FiveTeam { id: string; name: string; members: string[]; colour: number; score: number }
export interface FiveState {
  config: FiveConfig;
  players: { id: string; name: string }[];
  teams: FiveTeam[];
  prompts: Prompt[];
  index: number;                       // current prompt
  found: Record<number, string[]>;     // per prompt: indexes of answers found
  log: { teamId: string; playerId: string; text: string; ok: boolean }[];
  endsAt: number;
  stage: "playing" | "done";
}

export type SetupResult = { ok: true; state: FiveState } | { ok: false; error: "too_few_players" };

export function setup(players: { id: string; name: string }[], config: FiveConfig, rng: Rng, now: number, avoid: ReadonlySet<string> = new Set()): SetupResult {
  if (players.length < 2) return { ok: false, error: "too_few_players" };
  const teams = makeTeams(players.map((p) => p.id), Math.min(config.teams, players.length), rng).map((t, i) => ({ id: t.id, name: `الفريق ${i + 1}`, members: t.members, colour: i, score: 0 }));
  if (teams.length < 2) return { ok: false, error: "too_few_players" };
  const prompts = unseenFirst(PROMPTS, promptKey, avoid, rng).slice(0, config.prompts);
  return { ok: true, state: { config, players, teams, prompts, index: 0, found: {}, log: [], endsAt: now + config.seconds * 1000, stage: "playing" } };
}

export interface Ctx { now: number }

export function act(state: FiveState, actor: string, isHost: boolean, action: string, payload: unknown, ctx: Ctx): FiveState | null {
  if (state.stage === "done") return null;
  const s = JSON.parse(JSON.stringify(state)) as FiveState;
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  let ok = false;
  switch (action) {
    case "answer": {
      const team = s.teams.find((t) => t.members.includes(actor));
      if (!team || s.stage !== "playing" || ctx.now > s.endsAt + 1500 || typeof p.text !== "string") break;
      const text = p.text.trim().slice(0, 40);
      if (!text) break;
      const prompt = s.prompts[s.index];
      const found = s.found[s.index] ?? [];
      const idx = matchAnswer(text, prompt.answers.map((a, i) => ({ index: i, spellings: a.spellings })));
      const isNew = idx >= 0 && !found.includes(String(idx));
      if (isNew) {
        s.found[s.index] = [...found, String(idx)];
        team.score += 1;
      }
      s.log.push({ teamId: team.id, playerId: actor, text, ok: isNew });
      ok = true;
      break;
    }
    case "next": // the host ends this prompt (time up or all found) and moves on
      if (!isHost || s.stage !== "playing") break;
      if (s.index + 1 >= s.prompts.length) s.stage = "done";
      else { s.index += 1; s.endsAt = ctx.now + s.config.seconds * 1000; }
      ok = true;
      break;
    case "end":
      if (!isHost) break;
      s.stage = "done";
      ok = true;
      break;
  }
  return ok ? s : null;
}

export interface FiveHostView {
  game: "fiveRight"; kind: "table";
  teams: { id: string; name: string; members: string[]; colour: number; score: number }[];
  players: { id: string; name: string }[];
  prompt: { ar: string; en: string; total: number; shown: { index: number; text: string }[] } | null;
  promptNumber: number;
  promptsTotal: number;
  endsAt: number;
  done: boolean;
  winners: string[];
}
export interface FivePlayerView extends Omit<FiveHostView, "kind"> { kind: "player"; me: { id: string; teamId: string | null } }

function base(s: FiveState): FiveHostView {
  const best = Math.max(...s.teams.map((t) => t.score));
  const prompt = s.stage === "done" ? null : s.prompts[s.index];
  const found = s.found[s.index] ?? [];
  return {
    game: "fiveRight", kind: "table",
    teams: s.teams,
    players: s.players,
    prompt: prompt ? {
      ar: prompt.ar, en: prompt.en, total: prompt.answers.length,
      // shown answers are the ones found so far, in the order they were found
      shown: found.map((i) => ({ index: Number(i), text: prompt.answers[Number(i)].spellings[0] })),
    } : null,
    promptNumber: Math.min(s.index + 1, s.prompts.length),
    promptsTotal: s.prompts.length,
    endsAt: s.endsAt,
    done: s.stage === "done",
    winners: s.stage === "done" ? s.teams.filter((t) => t.score === best).map((t) => t.id) : [],
  };
}

export function hostView(s: FiveState): FiveHostView { return base(s); }
export function playerView(s: FiveState, id: string): FivePlayerView | FiveHostView {
  const team = s.teams.find((t) => t.members.includes(id));
  if (!team) return base(s);
  return { ...base(s), kind: "player", me: { id, teamId: team.id } };
}
