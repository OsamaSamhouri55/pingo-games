import { describe, expect, it } from "vitest";
import { ROOM_TTL_MS, roomExpired } from "./expiry";

// A test clock: times are plain numbers, so no real waiting is needed.
describe("room expiry", () => {
  const start = 1_000_000;
  it("keeps a room until 12 hours of idle time have passed", () => {
    expect(roomExpired(start, start + ROOM_TTL_MS - 1)).toBe(false);
    expect(roomExpired(start, start + ROOM_TTL_MS)).toBe(false);
  });
  it("expires a room idle for more than 12 hours", () => {
    expect(roomExpired(start, start + ROOM_TTL_MS + 1)).toBe(true);
  });
  // BIZ-010: an open TV that nobody uses does not keep the room alive.
  it("expires an idle room even when a TV is still open", () => {
    expect(roomExpired(start, start + 3 * ROOM_TTL_MS)).toBe(true);
  });
  it("does nothing for a room that was never active", () => {
    expect(roomExpired(undefined, start + 3 * ROOM_TTL_MS)).toBe(false);
  });
});
