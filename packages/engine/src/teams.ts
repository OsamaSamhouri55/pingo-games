import type { Rng } from "./rng";

// Team assignment (PLAN section 3 building block): random split. 0 teams = everyone plays alone.
export interface Team { id: string; members: string[]; colour: number }

export function makeTeams(ids: string[], teamCount: number, rng: Rng): Team[] {
  const n = teamCount <= 0 ? ids.length : Math.min(Math.floor(teamCount), ids.length);
  const teams: Team[] = Array.from({ length: n }, (_, i) => ({ id: `t${i + 1}`, members: [], colour: i }));
  rng.shuffle(ids).forEach((id, i) => teams[i % n].members.push(id));
  return teams;
}
