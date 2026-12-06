import { describe, expect, it } from "vitest";
import { STRINGS } from "./i18n";
import { START_GAME_IDS } from "@pingo/shared/light";
import { GAMES } from "./games-catalog";

describe("games catalog", () => {
  it("has the 16 games, each once", () => {
    expect(GAMES.length).toBe(16);
    expect(new Set(GAMES.map((g) => g.id)).size).toBe(16);
  });
  it("names match the app's translations in both languages", () => {
    for (const g of GAMES) {
      expect(STRINGS.ar[g.id], g.id).toBe(g.name.ar);
      expect(STRINGS.en[g.id], g.id).toBe(g.name.en);
    }
  });
  it("covers exactly the games a host can start (one list, ARCH-001)", () => {
    expect(new Set(GAMES.map((g) => g.id))).toEqual(new Set(START_GAME_IDS));
  });
});
