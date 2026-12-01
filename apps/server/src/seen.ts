// Seen history (ARCH-008): one row per player per game, holding the keys that player has seen.
// Writes are one atomic statement per player (the union of the stored keys and the new ones), so two games ending at
// the same time cannot lose each other's keys.

const UPSERT = `INSERT INTO seen_games (user_id, game, keys_json) VALUES (?, ?, ?)
  ON CONFLICT(user_id, game) DO UPDATE SET keys_json = (
    SELECT json_group_array(value) FROM (
      SELECT value FROM json_each(seen_games.keys_json)
      UNION
      SELECT value FROM json_each(excluded.keys_json)
    ))`;

// Records the keys a finished game used, for each logged-in player who played it.
export async function recordSeen(db: D1Database, userIds: string[], game: string, keys: string[]): Promise<void> {
  if (userIds.length === 0 || keys.length === 0) return;
  const json = JSON.stringify([...new Set(keys)]);
  await db.batch(userIds.map((u) => db.prepare(UPSERT).bind(u, game, json)));
}

// Every key the given players have seen, across all their games (D1 caps the bound parameters per statement, so 90 at a time).
export async function loadSeen(db: D1Database, userIds: string[]): Promise<Set<string>> {
  const out = new Set<string>();
  for (let i = 0; i < userIds.length; i += 90) {
    const part = userIds.slice(i, i + 90);
    const marks = part.map(() => "?").join(",");
    const { results } = await db.prepare(`SELECT keys_json AS keys FROM seen_games WHERE user_id IN (${marks})`).bind(...part).all<{ keys: string }>();
    for (const r of results ?? []) for (const k of JSON.parse(r.keys) as string[]) out.add(k);
  }
  return out;
}
