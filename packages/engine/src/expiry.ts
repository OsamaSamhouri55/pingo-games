// Rooms expire after 12 hours idle (PLAN section 3). The room wipes itself the next time it is opened,
// if it has been idle that long and nobody is still connected.
export const ROOM_TTL_MS = 12 * 60 * 60 * 1000;

export function roomExpired(lastActive: number | undefined, now: number, openSockets: number): boolean {
  return !!lastActive && now - lastActive > ROOM_TTL_MS && openSockets === 0;
}
