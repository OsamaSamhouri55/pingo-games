import { describe, expect, it } from "vitest";
import { placeOf, standings } from "./standings";

describe("standings", () => {
  it("is null until the game is over, and needs named scores", () => {
    expect(standings({ done: false, players: [{ id: "a", name: "A", score: 1 }] })).toBeNull();
    expect(standings({ done: true, teams: [{ id: "t", score: 1 }] })).toBeNull();
  });
  it("ranks, with ties sharing a place", () => {
    const rows = standings({ done: true, players: [{ id: "a", name: "A", score: 3 }, { id: "b", name: "B", score: 9 }, { id: "c", name: "C", score: 3 }] }) ?? [];
    expect(rows.map((r) => placeOf(rows, r))).toEqual([2, 1, 2]);
  });
});
