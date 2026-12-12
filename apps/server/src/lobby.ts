// Who sits where (ADR 0003, step 4): the seat each account and guest holds in a room, and the players the host removed.
// The Room asks this module for seats; it does not read those keys itself. Seat ids are random per room (ARCH-017),
// and a guest's seat is kept by a secret the server issued (SEC-012).
import type { Lobby } from "@pingo/engine";
import { hashToken } from "./auth";

// SEC-017: ids the host removed. The running game still holds them, so they may not act until they join again or the game ends.
const REMOVED_KEY = "removed";

export class Seats {
  constructor(private storage: DurableObjectStorage) {}

  // Question ids this lobby's logged-in players have already seen.
  // ARCH-017: a seat id is random per room and never an account id. The map from account to seat lives in storage.
  async seatMap(): Promise<Record<string, string>> {
    return (await this.storage.get<Record<string, string>>("seats")) ?? {};
  }
  async seatFor(userId: string): Promise<string> {
    const map = await this.seatMap();
    if (map[userId]) return map[userId];
    map[userId] = crypto.randomUUID();
    await this.storage.put("seats", map);
    return map[userId];
  }
  // A guest's seat (SEC-012). A known resume secret gives back its seat. A seat from before secrets existed is claimed once
  // with its id (the transition), and gets a secret. Anything else is a new seat. The map is saved only if the join works.
  async guestSeat(token: string | undefined, lobby: Lobby): Promise<{ seat: string; resume?: string; persist?: () => Promise<void> }> {
    const guests = (await this.storage.get<Record<string, string>>("guests")) ?? {};
    if (token) {
      const seatOfSecret = guests[await hashToken(token)];
      if (seatOfSecret) return { seat: seatOfSecret };
      const seats = Object.values(guests);
      const legacy = lobby.players.some((p) => p.playerId === token) && !seats.includes(token);
      if (legacy) return this.issueGuest(guests, token);
    }
    return this.issueGuest(guests, crypto.randomUUID());
  }

  async issueGuest(guests: Record<string, string>, seat: string) {
    const resume = crypto.randomUUID();
    const next = { ...guests, [await hashToken(resume)]: seat };
    return { seat, resume, persist: () => this.storage.put("guests", next).then(() => undefined) };
  }

  // The account behind a seat, or null for a guest (or a seat from before this change).
  async userOf(playerId: string): Promise<string | null> {
    const map = await this.seatMap();
    return Object.keys(map).find((u) => map[u] === playerId) ?? null;
  }

  async removedIds(): Promise<string[]> {
    return (await this.storage.get<string[]>(REMOVED_KEY)) ?? [];
  }

  async rememberRemoved(playerId: string) {
    await this.storage.put(REMOVED_KEY, [...(await this.removedIds()), playerId]);
  }

  async forgetRemoved(playerId: string) {
    const ids = await this.removedIds();
    if (ids.includes(playerId)) await this.storage.put(REMOVED_KEY, ids.filter((id) => id !== playerId));
  }

  // A game is starting or ending: removals last only as long as the game they were made in (SEC-017).
  async clearRemoved(): Promise<void> {
    await this.storage.delete(REMOVED_KEY);
  }
}
