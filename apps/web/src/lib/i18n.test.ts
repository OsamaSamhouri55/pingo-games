import { describe, expect, it } from "vitest";
import { STRINGS } from "./i18n";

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
