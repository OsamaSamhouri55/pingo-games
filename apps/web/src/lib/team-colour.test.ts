import { describe, expect, it } from "vitest";
import { teamText } from "./team-colour";

describe("team text colour", () => {
  it("maps a team fill to its text colour", () => {
    expect(teamText("var(--color-team-1)")).toBe("var(--color-team-1-text)");
    expect(teamText("var(--color-team-10)")).toBe("var(--color-team-10-text)");
  });
  it("falls back to the body text colour for anything else", () => {
    expect(teamText("var(--color-primary)")).toBe("var(--color-text)");
    expect(teamText("")).toBe("var(--color-text)");
  });
});
