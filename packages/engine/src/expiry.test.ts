import { describe, expect, it } from "vitest";
import { ROOM_TTL_MS, roomExpired } from "./expiry";

// A test clock: times are plain numbers, so no real waiting is needed.
describe("room expiry", () => {
  const start = 1_000_000;
  it("keeps a room until 12 hours of idle time have passed", () => {
    expect(roomExpired(start, start + ROOM_TTL_MS - 1, 0)).toBe(false);
    expect(roomExpired(start, start + ROOM_TTL_MS, 0)).toBe(false);
  });
  it("expires a room idle for more than 12 hours with nobody connected", () => {
    expect(roomExpired(start, start + ROOM_TTL_MS + 1, 0)).toBe(true);
  });
  it("never expires a room while someone is still connected", () => {
    expect(roomExpired(start, start + 3 * ROOM_TTL_MS, 1)).toBe(false);
  });
  it("does nothing for a room that was never active", () => {
    expect(roomExpired(undefined, start + 3 * ROOM_TTL_MS, 0)).toBe(false);
  });
});
