import { describe, expect, it } from "vitest";
import { STRINGS } from "./i18n";

// Every UI string exists in both languages, including nested tables (landing, mafia roles, plurals).
const keysOf = (o: Record<string, unknown>, p = ""): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? keysOf(v as Record<string, unknown>, p + k + ".") : [p + k]));
const valuesOf = (o: unknown): string[] =>
  typeof o === "string" ? [o] : Array.isArray(o) ? o.flatMap(valuesOf) : o && typeof o === "object" ? Object.values(o).flatMap(valuesOf) : [];

describe("string table", () => {
  it("has the same keys in Arabic and English", () => {
    // Count nouns differ by language on purpose (Arabic has six forms, English two), so plural tables are checked separately.
    const noPlurals = (k: string) => !k.startsWith("plural.");
    const ar = keysOf(STRINGS.ar).filter(noPlurals).sort();
    const en = keysOf(STRINGS.en).filter(noPlurals).sort();
    expect(en.filter((k) => !ar.includes(k))).toEqual([]);
    expect(ar.filter((k) => !en.includes(k))).toEqual([]);
  });
  it("has no empty strings", () => {
    for (const lang of ["ar", "en"] as const) {
      for (const v of valuesOf(STRINGS[lang])) expect(v.trim()).not.toBe("");
    }
  });
  it("count tables have at least one and other in both languages", () => {
    for (const lang of ["ar", "en"] as const) {
      for (const [noun, forms] of Object.entries(STRINGS[lang].plural)) {
        expect(typeof forms.one, lang + " " + noun).toBe("string");
        expect(typeof forms.other, lang + " " + noun).toBe("string");
      }
    }
  });
  it("landing has the same number of games in both languages", () => {
    expect(STRINGS.ar.landing.games.length).toBe(STRINGS.en.landing.games.length);
    expect(STRINGS.en.landing.games.map((g) => g.id)).toEqual(STRINGS.ar.landing.games.map((g) => g.id));
  });
});

// A11Y-026: the Arabic table addresses the player in the friendly singular (أنت / أنتِ), not the plural.
describe("Arabic address form (A11Y-026)", () => {
  it("no plural imperatives or possessives addressing the player", () => {
    const plural = /(اضغطوا|اختاروا|انتظروا|امسحوا|افتحوا|انضموا|اكتبوا|استنوا|اسألوا|خمّنوا|رشّحوا|طبّقوا|جوابكم|دوركم|جوالاتكم|جوالكم|بهواتفكم|أسئلتكم|أنتم|حضرتك)/;
    const bad: string[] = [];
    const walk = (o: unknown, p: string) => {
      if (typeof o === "string") { if (plural.test(o)) bad.push(p + ": " + o); }
      else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) walk(v, p ? p + "." + k : k);
    };
    walk(STRINGS.ar, "");
    expect(bad).toEqual([]);
  });
});
