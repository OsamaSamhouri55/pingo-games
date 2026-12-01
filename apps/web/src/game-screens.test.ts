// ARCH-009: every game has a TV screen and a phone screen. The typed records make a missing game a compile error;
// this test also checks the runtime tables, so a rename shows up in the test run.
import { describe, expect, it } from "vitest";
import { PHONE_FOR, TABLE_FOR } from "./game-screens";

const VIEW_GAMES = [
  "auction", "boardQuiz", "cipher", "charades", "dakheel", "drawing", "fiveRight", "fillList", "letters", "mafia",
  "mafiaApp", "oneHint", "scale", "seenJeem", "secretHitler", "whoAmI", "wordChain",
];

describe("game screen registry (ARCH-009)", () => {
  it("has a TV screen for every game view", () => {
    expect(Object.keys(TABLE_FOR).sort()).toEqual([...VIEW_GAMES].sort());
  });
  it("has a phone screen for every game view", () => {
    expect(Object.keys(PHONE_FOR).sort()).toEqual([...VIEW_GAMES].sort());
  });
});
