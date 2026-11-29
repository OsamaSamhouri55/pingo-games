// Final standings of a game, shared by the TV podium, the phone list and the saved-game history.
// Only games whose views carry named players or teams with scores have standings; the rest return null.

export interface Standing { id: string; name: string; score: number }

export function standings(view: unknown): Standing[] | null {
  const v = view as {
    done?: boolean; round?: string; phase?: string;
    players?: { id: string; name?: string; score?: number }[];
    teams?: { id: string; name?: string; score?: number }[];
  };
  const finished = v.done === true || v.round === "done" || v.phase === "ended";
  if (!finished) return null;
  const pick = (list?: { id: string; name?: string; score?: number }[]) =>
    list && list.length > 0 && list.every((x) => typeof x.score === "number" && typeof x.name === "string" && x.name !== "")
      ? list.map((x) => ({ id: x.id, name: x.name as string, score: x.score as number })) : null;
  return pick(v.teams) ?? pick(v.players);
}

// Places, with ties sharing a place.
export const placeOf = (rows: Standing[], r: Standing) => rows.filter((x) => x.score > r.score).length + 1;
