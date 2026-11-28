import type { Rng } from "@pingo/engine";

// House roles shared by both narrator modes (PLAN 5.1).
export type SpecialRole = "mafia" | "secretMafia" | "mafiaJack" | "sheikh" | "queen" | "sniper" | "citizenJack";
export type MafiaRole = SpecialRole | "citizen";
export const SPECIAL_ROLES: SpecialRole[] = ["mafia", "secretMafia", "mafiaJack", "sheikh", "queen", "sniper", "citizenJack"];
export const MAFIA_TEAM: ReadonlySet<MafiaRole> = new Set<MafiaRole>(["mafia", "secretMafia", "mafiaJack"]);

export type RoleCounts = Record<SpecialRole, number>;
export type Winner = "citizens" | "mafia" | null;

export const MIN_PLAYERS = 4; // the plan says 6–20; 4 lets a small group still play

// The Sheikh's check: the Secret Mafia (شيخ المافيا) shows as Not Mafia.
export function looksLikeMafia(role: MafiaRole | undefined): boolean {
  return role === "mafia" || role === "mafiaJack";
}

// About one Mafia-team member per 3–4 players; specials turn on as numbers grow.
export function suggestCounts(playerCount: number): RoleCounts {
  const n = Math.max(0, playerCount);
  const team = Math.max(1, Math.round(n / 3.5));
  const secretMafia = n >= 8 ? 1 : 0;
  const mafiaJack = n >= 10 ? 1 : 0;
  return {
    mafia: Math.max(1, team - secretMafia - mafiaJack),
    secretMafia,
    mafiaJack,
    sheikh: n >= 5 ? 1 : 0,
    queen: n >= 6 ? 1 : 0,
    sniper: n >= 9 ? 1 : 0,
    citizenJack: n >= 11 ? 1 : 0,
  };
}

// Untrusted input from the host's settings form → safe counts.
export function normaliseCounts(raw: unknown): RoleCounts {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return Object.fromEntries(
    SPECIAL_ROLES.map((role) => {
      const v = r[role];
      return [role, typeof v === "number" && Number.isFinite(v) ? Math.min(20, Math.max(0, Math.floor(v))) : 0];
    }),
  ) as RoleCounts;
}

export type DealError = "too_few_players" | "no_mafia" | "too_many_roles" | "too_many_mafia";

// Roles are always dealt at random with the seeded RNG; nobody chooses who gets what.
export function dealRoles(
  ids: string[], counts: RoleCounts, rng: Rng,
): { ok: true; roles: Record<string, MafiaRole> } | { ok: false; error: DealError } {
  if (ids.length < MIN_PLAYERS) return { ok: false, error: "too_few_players" };
  const team = counts.mafia + counts.secretMafia + counts.mafiaJack;
  if (team < 1) return { ok: false, error: "no_mafia" };
  const specials = SPECIAL_ROLES.reduce((sum, r) => sum + counts[r], 0);
  if (specials > ids.length) return { ok: false, error: "too_many_roles" };
  // Mafia must start outnumbered, or they have already won.
  if (team >= ids.length - team) return { ok: false, error: "too_many_mafia" };

  const deck: MafiaRole[] = [];
  for (const r of SPECIAL_ROLES) for (let i = 0; i < counts[r]; i++) deck.push(r);
  while (deck.length < ids.length) deck.push("citizen");
  const dealt = rng.shuffle(deck);
  return { ok: true, roles: Object.fromEntries(ids.map((id, i) => [id, dealt[i]])) };
}

// Citizens win when every Mafia-team member is dead; Mafia wins at parity (PLAN 5.1).
export function winnerOf(ids: string[], roles: Record<string, MafiaRole>, alive: Record<string, boolean>): Winner {
  const living = ids.filter((id) => alive[id]);
  const mafia = living.filter((id) => MAFIA_TEAM.has(roles[id])).length;
  if (mafia === 0) return "citizens";
  if (mafia >= living.length - mafia) return "mafia";
  return null;
}
