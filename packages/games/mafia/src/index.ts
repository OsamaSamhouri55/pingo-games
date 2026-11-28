import type { Rng } from "@pingo/engine";
import { dealRoles, MAFIA_TEAM, winnerOf, type DealError, type MafiaRole, type RoleCounts } from "./roles";

// Mafia with the group's house roles (PLAN 5.1), human-narrator mode: roles are dealt by the
// server, a person narrates out loud, and the narrator's phone tracks deaths and phases.
// The app-narrator mode lives in ./auto.ts.

export * from "./roles";
export * as auto from "./auto";
export type { AppRules, AppHostView, AppPlayerView, AppPublicPlayer, Prompt, PromptKind, NightChoice, Check, VoteResult, Phase } from "./auto";

export interface MafiaConfig {
  counts: RoleCounts;
  narratorId: string;
}

export interface MafiaPlayer { id: string; name: string }

export interface MafiaState {
  narratorId: string;
  players: MafiaPlayer[];             // excludes the narrator
  narratorName: string;
  roles: Record<string, MafiaRole>;
  alive: Record<string, boolean>;
  phase: "night" | "day";
  round: number;
  ended: boolean;
}

export type SetupResult = { ok: true; state: MafiaState } | { ok: false; error: DealError | "bad_narrator" };

export function setup(lobbyPlayers: MafiaPlayer[], config: MafiaConfig, rng: Rng): SetupResult {
  const narrator = lobbyPlayers.find((p) => p.id === config.narratorId);
  if (!narrator) return { ok: false, error: "bad_narrator" };
  const players = lobbyPlayers.filter((p) => p.id !== config.narratorId);
  const dealt = dealRoles(players.map((p) => p.id), config.counts, rng);
  if (!dealt.ok) return dealt;
  const alive = Object.fromEntries(players.map((p) => [p.id, true]));
  return {
    ok: true,
    state: { narratorId: narrator.id, narratorName: narrator.name, players, roles: dealt.roles, alive, phase: "night", round: 1, ended: false },
  };
}

// ---- narrator actions (the app keeps the record; the narrator runs the table) ----
export type MafiaAction =
  | { action: "toggleAlive"; payload: { playerId: string } }
  | { action: "setPhase"; payload: { phase: "night" | "day" } }
  | { action: "end" };

export function act(state: MafiaState, actorId: string, action: string, payload: unknown): MafiaState | null {
  if (actorId !== state.narratorId || state.ended) return null;
  const p = (payload ?? {}) as Record<string, unknown>;
  if (action === "toggleAlive" && typeof p.playerId === "string" && p.playerId in state.alive) {
    return { ...state, alive: { ...state.alive, [p.playerId]: !state.alive[p.playerId] } };
  }
  if (action === "setPhase" && (p.phase === "night" || p.phase === "day")) {
    const round = p.phase === "night" && state.phase === "day" ? state.round + 1 : state.round;
    return { ...state, phase: p.phase, round };
  }
  if (action === "end") return { ...state, ended: true };
  return null;
}

// Shown to the narrator as a hint.
export function winner(state: MafiaState) {
  return winnerOf(state.players.map((p) => p.id), state.roles, state.alive);
}

// ---- views: hidden information never leaves the server unless the viewer may see it ----
export interface PublicPlayer { id: string; name: string; alive: boolean; role?: MafiaRole }

export interface MafiaHostView {
  game: "mafia"; kind: "table";
  phase: "night" | "day"; round: number; ended: boolean;
  narratorName: string;
  players: PublicPlayer[];           // roles only after the game ends
  winner: "citizens" | "mafia" | null; // only after the game ends
}

export interface MafiaPlayerView {
  game: "mafia"; kind: "player";
  phase: "night" | "day"; round: number; ended: boolean;
  narratorName: string;
  role: MafiaRole;
  alive: boolean;
  teammates: { name: string; role: MafiaRole }[]; // Mafia team only
  players: PublicPlayer[];
}

export interface MafiaNarratorView {
  game: "mafia"; kind: "narrator";
  phase: "night" | "day"; round: number; ended: boolean;
  players: (PublicPlayer & { role: MafiaRole })[];
  winner: "citizens" | "mafia" | null;
}

export function hostView(state: MafiaState): MafiaHostView {
  return {
    game: "mafia", kind: "table",
    phase: state.phase, round: state.round, ended: state.ended, narratorName: state.narratorName,
    players: state.players.map((p) => ({ id: p.id, name: p.name, alive: state.alive[p.id], ...(state.ended ? { role: state.roles[p.id] } : {}) })),
    winner: state.ended ? winner(state) : null,
  };
}

export function playerView(state: MafiaState, id: string): MafiaPlayerView | MafiaNarratorView | MafiaHostView {
  if (id === state.narratorId) {
    return {
      game: "mafia", kind: "narrator",
      phase: state.phase, round: state.round, ended: state.ended,
      players: state.players.map((p) => ({ id: p.id, name: p.name, alive: state.alive[p.id], role: state.roles[p.id] })),
      winner: winner(state),
    };
  }
  const role = state.roles[id];
  if (!role) return hostView(state); // joined after the deal: watch only
  const onMafia = MAFIA_TEAM.has(role);
  return {
    game: "mafia", kind: "player",
    phase: state.phase, round: state.round, ended: state.ended, narratorName: state.narratorName,
    role,
    alive: state.alive[id],
    teammates: onMafia
      ? state.players.filter((p) => p.id !== id && MAFIA_TEAM.has(state.roles[p.id])).map((p) => ({ name: p.name, role: state.roles[p.id] }))
      : [],
    players: hostView(state).players,
  };
}
