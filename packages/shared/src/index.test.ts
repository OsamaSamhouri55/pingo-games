import { describe, expect, it } from "vitest";
import { ClientMessage, MAX_NAME, RoomCode, generateRoomCode, ROOM_CODE_ALPHABET } from "./index";

describe("room codes", () => {
  it("never contains confusing characters", () => {
    expect(ROOM_CODE_ALPHABET).not.toMatch(/[O0I1]/);
  });
  it("generates valid 4-letter codes", () => {
    for (let i = 0; i < 200; i++) expect(RoomCode.safeParse(generateRoomCode()).success).toBe(true);
  });
  // ARCH-033: a room code is a join credential, so the default must come from the Web Crypto random source.
  it("does not use Math.random by default", () => {
    const original = Math.random;
    Math.random = () => { throw new Error("Math.random used"); };
    try {
      expect(() => generateRoomCode()).not.toThrow();
    } finally {
      Math.random = original;
    }
  });
  it("rejects codes with O, 0, I or 1", () => {
    expect(RoomCode.safeParse("AB0C").success).toBe(false);
    expect(RoomCode.safeParse("ABIC").success).toBe(false);
  });
});

describe("client messages", () => {
  it("accepts a valid join", () => {
    expect(ClientMessage.safeParse({ type: "join", name: "Osama" }).success).toBe(true);
    // Usage detail (usage events): how the phone reached the join page, and how long it was open first. Both optional.
    expect(ClientMessage.safeParse({ type: "join", name: "Osama", method: "qr", sinceOpenMs: 4200 }).success).toBe(true);
    expect(ClientMessage.safeParse({ type: "join", name: "Osama", method: "pigeon" }).success).toBe(false);
    expect(ClientMessage.safeParse({ type: "join", name: "Osama", sinceOpenMs: -1 }).success).toBe(false);
    expect(ClientMessage.safeParse({ type: "join", name: "Osama", sinceOpenMs: 86_400_001 }).success).toBe(false);
  });
  // OPS-015: the same limit everywhere. A name a player can register with (up to 20) can always join.
  it("accepts a 20-character name, the same limit as registration", () => {
    expect(ClientMessage.safeParse({ type: "join", name: "a".repeat(MAX_NAME) }).success).toBe(true);
  });
  it("rejects names over 20 characters", () => {
    expect(ClientMessage.safeParse({ type: "join", name: "a".repeat(MAX_NAME + 1) }).success).toBe(false);
  });
  it("rejects unknown message types", () => {
    expect(ClientMessage.safeParse({ type: "hack" }).success).toBe(false);
  });
});
