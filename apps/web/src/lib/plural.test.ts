import { describe, expect, it } from "vitest";
import { countOf } from "../ui";
import { STRINGS } from "./i18n";

// A11Y-014: Arabic count nouns need the right form for each count (CLDR: zero, one, two, few, many, other).
const ar = STRINGS.ar.plural;
const en = STRINGS.en.plural;

describe("Arabic count forms (A11Y-014)", () => {
  it("coins: 1, 2 (dual), 3 to 10 (few), 11 and up (many/other)", () => {
    expect(countOf(ar.coin, 1)).toBe("١ عملة");
    expect(countOf(ar.coin, 2)).toBe("عملتين");
    expect(countOf(ar.coin, 3)).toBe("٣ عملات");
    expect(countOf(ar.coin, 10)).toBe("١٠ عملات");
    expect(countOf(ar.coin, 11)).toBe("١١ عملة");
  });
  it("points follow the same rule", () => {
    expect(countOf(ar.point, 2)).toBe("نقطتين");
    expect(countOf(ar.point, 5)).toBe("٥ نقاط");
  });
  it("lives: 1 and 2 have their own words, 3 to 10 use the plural", () => {
    expect(countOf(ar.life, 1)).toBe("روح واحدة");
    expect(countOf(ar.life, 2)).toBe("روحين");
    expect(countOf(ar.life, 4)).toBe("٤ أرواح");
  });
  it("players: the minimum uses the dual for two", () => {
    expect(countOf(ar.player, 2)).toBe("لاعبين");
    expect(countOf(ar.player, 4)).toBe("٤ لاعبين");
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

import { fmt } from "../ui";
// A11Y-025: Arabic numbers use Arabic-Indic digits; English and names are unchanged.
describe("numerals (A11Y-025)", () => {
  it("numbers in an Arabic template use Arabic-Indic digits", () => {
    expect(fmt("{n} من {max} لاعبين", { n: 3, max: 4 })).toBe("٣ من ٤ لاعبين");
  });
  it("English templates keep Western digits", () => {
    expect(fmt("{n} of {max} players", { n: 3, max: 4 })).toBe("3 of 4 players");
  });
  it("names are not converted", () => {
    // The Latin name keeps its Western digits. It is also isolated (U+2068 … U+2069), since it is in an Arabic sentence.
    expect(fmt("{name} كسب البطاقة", { name: "a11y_38250" })).toBe("\u2068a11y_38250\u2069 كسب البطاقة");
  });
  it("the Arabic table has no ASCII digits outside placeholders", () => {
    const bad: string[] = [];
    const walk = (o: unknown, p: string) => {
      if (typeof o === "string") { if (/[0-9]/.test(o.replace(/\{[^}]*\}/g, ""))) bad.push(p + ": " + o); }
      else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) walk(v, p ? p + "." + k : k);
    };
    walk(STRINGS.ar, "");
    expect(bad).toEqual([]);
  });
});

// A11Y-025: numbers rendered in JSX go through num(), so Arabic screens show Arabic-Indic digits.
import { readFileSync, readdirSync } from "node:fs";
describe("numerals in screens (A11Y-025)", () => {
  it("the setup screens format their seconds options with num()", () => {
    const dir = new URL("../setup/", import.meta.url);
    const files = readdirSync(dir).filter((f) => f.endsWith(".tsx") && !f.includes(" 2"));
    const raw = files.filter((f) => readFileSync(new URL(f, dir), "utf8").includes("${n} ${t.secondsShort}"));
    expect(raw).toEqual([]);
  });
  it("results and join show numbers through num()", () => {
    expect(readFileSync(new URL("../results.tsx", import.meta.url), "utf8")).toContain("{num(place, t)}");
    expect(readFileSync(new URL("../screens/join.tsx", import.meta.url), "utf8")).toContain("{num(p.seat + 1, t)}");
  });
});
