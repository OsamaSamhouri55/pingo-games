import { describe, expect, it } from "vitest";
import { countOf } from "../ui";
import { STRINGS } from "./i18n";

// A11Y-014: Arabic count nouns need the right form for each count (CLDR: zero, one, two, few, many, other).
const ar = STRINGS.ar.plural;
const en = STRINGS.en.plural;

describe("Arabic count forms (A11Y-014)", () => {
  it("coins: 1, 2 (dual), 3 to 10 (few), 11 and up (many/other)", () => {
    expect(countOf(ar.coin, 1)).toBe("1 عملة");
    expect(countOf(ar.coin, 2)).toBe("عملتان");
    expect(countOf(ar.coin, 3)).toBe("3 عملات");
    expect(countOf(ar.coin, 10)).toBe("10 عملات");
    expect(countOf(ar.coin, 11)).toBe("11 عملة");
  });
  it("points follow the same rule", () => {
    expect(countOf(ar.point, 2)).toBe("نقطتان");
    expect(countOf(ar.point, 5)).toBe("5 نقاط");
  });
  it("lives: 1 and 2 have their own words, 3 to 10 use the plural", () => {
    expect(countOf(ar.life, 1)).toBe("روح واحدة");
    expect(countOf(ar.life, 2)).toBe("روحان");
    expect(countOf(ar.life, 4)).toBe("4 أرواح");
  });
  it("players: the minimum uses the dual for two", () => {
    expect(countOf(ar.player, 2)).toBe("لاعبين");
    expect(countOf(ar.player, 4)).toBe("4 لاعبين");
  });
});

describe("English count forms keep singular and plural", () => {
  it("one and other", () => {
    expect(countOf(en.coin, 1)).toBe("1 coin");
    expect(countOf(en.coin, 3)).toBe("3 coins");
    expect(countOf(en.life, 1)).toBe("1 life");
    expect(countOf(en.life, 2)).toBe("2 lives");
  });
});
