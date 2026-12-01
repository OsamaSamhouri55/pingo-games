// ARCH-027: one team lookup for every game, so the membership rule lives in one place.
import { describe, expect, it } from "vitest";
import { teamIndexOf, teamOf, type Team } from "./teams";

const teams: Team[] = [
  { id: "t1", members: ["a", "b"], colour: 0 },
  { id: "t2", members: ["c"], colour: 1 },
];

describe("teamOf", () => {
  it("returns the team that holds the player", () => {
    expect(teamOf(teams, "c")).toBe(teams[1]);
  });
  it("returns null for a player on no team", () => {
    expect(teamOf(teams, "zz")).toBeNull();
  });
});

describe("teamIndexOf", () => {
  it("returns the index of the team that holds the player", () => {
    expect(teamIndexOf(teams, "a")).toBe(0);
    expect(teamIndexOf(teams, "c")).toBe(1);
  });
  it("returns null for a player on no team", () => {
    expect(teamIndexOf(teams, "zz")).toBeNull();
  });
});
