import { describe, expect, it } from "vitest";
import { standings } from "@pingo/shared/light";

describe("standings (final result)", () => {
  it("shows nothing until the game is over", () => {
    expect(standings({ done: false, players: [{ id: "a", name: "A", score: 3 }] })).toBeNull();
  });
  it("ranks named players or teams with scores once done", () => {
    const rows = standings({ done: true, players: [{ id: "a", name: "A", score: 3 }, { id: "b", name: "B", score: 9 }] });
    expect(rows?.map((r) => r.id)).toEqual(["a", "b"]);
    expect(rows?.[1].score).toBe(9);
  });
  it("uses teams before players, and needs names", () => {
    expect(standings({ done: true, teams: [{ id: "t1", name: "Red", score: 2 }], players: [{ id: "a", name: "A", score: 9 }] })?.[0].name).toBe("Red");
    expect(standings({ done: true, teams: [{ id: "t1", score: 2 }] })).toBeNull();
  });
  it("a Seen Jeem or secret game end counts as finished", () => {
    expect(standings({ round: "done", teams: [{ id: "t1", name: "Red", score: 2 }] })).not.toBeNull();
    expect(standings({ phase: "ended", players: [{ id: "a", name: "A", score: 1 }] })).not.toBeNull();
  });
});
