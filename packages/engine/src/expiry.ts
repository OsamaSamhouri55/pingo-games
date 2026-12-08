// Rooms expire after 12 hours without activity (PLAN section 3), including when a TV is left open (BIZ-010).
// The room wipes itself when its idle check runs, and its open sockets are closed.
export const ROOM_TTL_MS = 12 * 60 * 60 * 1000;

export function roomExpired(lastActive: number | undefined, now: number): boolean {
  return !!lastActive && now - lastActive > ROOM_TTL_MS;
}
