// QA-011: a default team is shown in the viewer's language; a name typed by the host is shown as typed.
import { describe, expect, it } from "vitest";
import { showTeam } from "./ui";

describe("team names", () => {
  it("translates the default token and keeps a typed name", () => {
    expect(showTeam("team:2", { teamDefault: "Team {n}" })).toBe("Team 2");
    expect(showTeam("team:2", { teamDefault: "الفريق {n}" })).toBe("الفريق ٢");
    expect(showTeam("Red", { teamDefault: "Team {n}" })).toBe("Red");
    expect(showTeam(undefined, { teamDefault: "Team {n}" })).toBe("");
  });
});
