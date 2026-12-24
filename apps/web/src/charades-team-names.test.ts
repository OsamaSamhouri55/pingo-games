import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// QA-011: a default team is stored as "team:N". Every place the charades screen shows a team name must go through
// showTeam, so English and Arabic players never see the raw key. The screens need a running room to render, so this
// reads the source, like the other a11y and label guards.
const src = readFileSync(new URL("./charades.tsx", import.meta.url), "utf8");

describe("charades team names (QA-011)", () => {
  it("never interpolates a team's raw name", () => {
    expect(src).not.toMatch(/\{\s*tm\.name\s*\}/);
    expect(src).not.toMatch(/\{\s*turnTeam\?\.name\s*\}/);
  });

  it("shows every team name through showTeam", () => {
    expect(src).toContain("showTeam(tm.name, t)");
    expect(src).toContain("showTeam(turnTeam?.name, t)");
  });
});
