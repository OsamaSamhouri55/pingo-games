import { describe, expect, it } from "vitest";
import { hashPassword, hashToken, newSessionToken, tokenFromCookie, validPassword, validUsername, verifyPassword } from "./auth";

describe("usernames and passwords", () => {
  it("accepts 3–20 Arabic or English letters, digits or underscores only (BIZ-021)", () => {
    expect(validUsername("osama_1")).toBe(true);
    expect(validUsername("أحمد")).toBe(true);
    expect(validUsername("محمد_١")).toBe(true);
    expect(validUsername("ab")).toBe(false);
    expect(validUsername("bad name!")).toBe(false);
  });
  it("requires 8–128 character passwords with at least one digit", () => {
    expect(validPassword("abcdefgh")).toBe(false);
    expect(validPassword("abcdefg1")).toBe(true);
    expect(validPassword("12345678")).toBe(true);
    expect(validPassword("1234567")).toBe(false);
  });
});

describe("password hashing", () => {
  it("verifies the right password and rejects a wrong one", async () => {
    const { hash, salt } = await hashPassword("correct horse");
    expect(await verifyPassword("correct horse", hash, salt)).toBe(true);
    expect(await verifyPassword("wrong horse", hash, salt)).toBe(false);
  });
  it("uses a different salt each time, so equal passwords get different hashes", async () => {
    const a = await hashPassword("same password");
    const b = await hashPassword("same password");
    expect(a.salt).not.toBe(b.salt);
    expect(a.hash).not.toBe(b.hash);
  });
});

describe("sessions", () => {
  it("makes long random tokens and stores only their hash", async () => {
    const t = newSessionToken();
    expect(t).toMatch(/^[0-9a-f]{64}$/);
    expect(await hashToken(t)).not.toContain(t);
  });
  it("reads the session token from the cookie header", () => {
    const t = newSessionToken();
    expect(tokenFromCookie(`other=1; pingo_session=${t}; x=2`)).toBe(t);
    expect(tokenFromCookie("pingo_session=short")).toBeNull();
    expect(tokenFromCookie(null)).toBeNull();
  });
});
