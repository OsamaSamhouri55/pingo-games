import type { Rng } from "./rng";

// Team assignment (PLAN section 3 building block): random split. 0 teams = everyone plays alone.
export interface Team { id: string; members: string[]; colour: number }

export function makeTeams(ids: string[], teamCount: number, rng: Rng): Team[] {
  const n = teamCount <= 0 ? ids.length : Math.min(Math.floor(teamCount), ids.length);
  const teams: Team[] = Array.from({ length: n }, (_, i) => ({ id: `t${i + 1}`, members: [], colour: i }));
  rng.shuffle(ids).forEach((id, i) => teams[i % n].members.push(id));
  return teams;
}

// The team that holds a player, or null. Shared by every team game (ARCH-027).
export function teamOf<T extends { members: string[] }>(teams: readonly T[], playerId: string): T | null {
  return teams.find((t) => t.members.includes(playerId)) ?? null;
}

// The index of the team that holds a player, or null.
export function teamIndexOf(teams: readonly { members: string[] }[], playerId: string): number | null {
  const i = teams.findIndex((t) => t.members.includes(playerId));
  return i < 0 ? null : i;
}
