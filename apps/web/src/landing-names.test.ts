// BIZ-012: the landing page and the game picker show the same name for each game.
import { describe, expect, it } from "vitest";
import { LANDING_GAMES } from "./landing";
import { GAMES } from "./lib/games-catalog";

describe("landing names match the games catalogue (BIZ-012)", () => {
  it("every landing game has the catalogue's Arabic and English name", () => {
    for (const g of LANDING_GAMES) {
      const cat = GAMES.find((x) => x.name.en === g.name.en) ?? null;
      expect(cat, `no catalogue name for ${g.id}`).not.toBeNull();
      expect(g.name).toEqual(cat!.name);
    }
  });
});
