import { describe, expect, it } from "vitest";
import { STRINGS } from "./i18n";
import { CORE_STRINGS } from "./i18n/core";
import { GAME_PARTS, GAME_STRINGS } from "./i18n/games";


// Every UI string exists in both languages.
describe("string table", () => {
  it("has the same keys in Arabic and English", () => {
    const ar = Object.keys(STRINGS.ar).sort();
    const en = Object.keys(STRINGS.en).sort();
    expect(en.filter((k) => !ar.includes(k))).toEqual([]);
    expect(ar.filter((k) => !en.includes(k))).toEqual([]);
  });
  it("has no empty strings", () => {
    for (const lang of ["ar", "en"] as const) {
      for (const [k, v] of Object.entries(STRINGS[lang])) {
        expect(typeof v === "string" ? v.trim() : "x", `${lang}.${k}`).not.toBe("");
      }
    }
  });
});

// ARCH-009: the strings are split by area. A key in two areas would silently win in the merge, so forbid it.
describe("string areas", () => {
  it("no key is in both the app area and the games area", () => {
    for (const lang of ["ar", "en"] as const) {
      const overlap = Object.keys(CORE_STRINGS[lang]).filter((k) => k in GAME_STRINGS[lang]);
      expect(overlap, lang).toEqual([]);
    }
  });
});

// ARCH-009: the game strings are split by game. A key in two parts would silently win in the merge.
describe("game string parts", () => {
  it("no key is in two game parts, and the parts make up the games table", () => {
    for (const lang of ["ar", "en"] as const) {
      const owner = new Map<string, string>();
      for (const [name, part] of Object.entries(GAME_PARTS)) {
        for (const k of Object.keys(part[lang])) {
          expect(owner.has(k), `${lang}.${k} in ${name} and ${owner.get(k)}`).toBe(false);
          owner.set(k, name);
        }
      }
      expect(owner.size).toBe(Object.keys(GAME_STRINGS[lang]).length);
    }
  });
});
