// Usage events for the product numbers (join success, games started and finished).
// Counts and reasons only: no names, no raw player ids, no IP addresses.

export type UsageEvent =
  | "room_created"
  | "join_started"
  | "join_failed"
  | "join_seated"
  | "seat_reclaimed"
  | "game_selected"
  | "game_started"
  | "game_finished";

// HMAC-SHA256 of the seat id, keyed with the USAGE_SALT secret. Without the salt there is no hash, so none is stored.
export async function playerHash(salt: string | undefined, playerId: string): Promise<string | null> {
  if (!salt) return null;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(salt), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, enc.encode(playerId));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// The hash that ties usage events to one signed-in account. Deleting the account removes the rows with this hash,
// so no event outlives the account. The account ID itself is never stored. USAGE_SALT must not change once events exist.
export function accountUsageHash(salt: string | undefined, userId: string): Promise<string | null> {
  return playerHash(salt, `account:${userId}`);
}

// The hash for a guest, from the guest's seat id. Guests have no account, so their events stay until the retention rule.
export function guestUsageHash(salt: string | undefined, seat: string): Promise<string | null> {
  return playerHash(salt, `seat:${seat}`);
}

export interface UsageRecord {
  event: UsageEvent;
  roomCode?: string | null;
  roomSize?: number | null;
  playerHash?: string | null;
  detail?: string | null;
  // The join method the phone reported (qr, link or code), and the time its join page was open first (ms).
  method?: string | null;
  sinceOpenMs?: number | null;
}

// Counting must never break a game or a join, so a failed write is dropped.
export async function recordEvent(db: D1Database, rec: UsageRecord): Promise<void> {
  try {
    await db
      .prepare("INSERT INTO usage_events (event, room_code, room_size, player_hash, detail, method, since_open_ms) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(rec.event, rec.roomCode ?? null, rec.roomSize ?? null, rec.playerHash ?? null, rec.detail ?? null, rec.method ?? null, rec.sinceOpenMs ?? null)
      .run();
  } catch {
    /* the usage table may not be migrated yet, or D1 is down: the game goes on */
  }
}
