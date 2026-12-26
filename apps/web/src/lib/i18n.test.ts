import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { STRINGS } from "./i18n";
import { CORE_STRINGS } from "./i18n/core";
import { GAME_PARTS, GAME_STRINGS } from "./i18n/games";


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
  it("the landing page lists all 16 games and counts them in the heading", () => {
    const landing = fs.readFileSync(new URL("../landing.tsx", import.meta.url), "utf8");
    expect((landing.match(/\{ id: "/g) || []).length).toBe(16);
    const copy = fs.readFileSync(new URL("./i18n/landing.ts", import.meta.url), "utf8");
    expect((copy.match(/gamesTitle: "\{n\}/g) || []).length).toBe(2);
  });
});

// A11Y-026: group actions use the plural imperative and one player's lines use the singular. The formal pronouns
// (أنتم, حضرتك) are never used. The per-key split itself is checked in i18n-register.test.ts.
describe("Arabic address form (A11Y-026)", () => {
  it("no formal pronoun addresses the player", () => {
    const formal = /(?<![\u0600-\u06FF])(أنتم|حضرتك)(?![\u0600-\u06FF])/;
    const bad: string[] = [];
    const walk = (o: unknown, p: string) => {
      if (typeof o === "string") { if (formal.test(o)) bad.push(p + ": " + o); }
      else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) walk(v, p ? p + "." + k : k);
    };
    walk(STRINGS.ar, "");
    expect(bad).toEqual([]);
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

// A11Y-024 / QA-012: the landing page strings are in the string files too, and both languages have the same shape.
import { LANDING_STRINGS } from "./i18n/landing";
describe("landing strings", () => {
  const shape = (v: unknown): unknown =>
    Array.isArray(v) ? v.map(shape) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)])) : typeof v;
  it("Arabic and English have the same keys and the same structure", () => {
    expect(shape(LANDING_STRINGS.en)).toEqual(shape(LANDING_STRINGS.ar));
  });
});

// The 8 Dec Arabic rewrite (A11Y-026) replaced the dialect "لسا" with "ليس بعد" inside words as well as on its own, so
// "جلسات" (sessions) became "جليس بعدت". No Arabic string may have a letter glued to "ليس بعد", and "sign-in sessions"
// reads جلسات الدخول, as on the privacy page.
describe("Arabic: no word broken by the لسا replacement", () => {
  const all: string[] = [];
  const walk = (o: unknown) => {
    if (typeof o === "string") all.push(o);
    else if (o && typeof o === "object") Object.values(o).forEach(walk);
  };
  walk(STRINGS.ar);
  walk(LANDING_STRINGS.ar);
  it("no letter is glued to ليس بعد", () => {
    expect(all.filter((s) => /[\u0621-\u064A]ليس بعد|ليس بعد[\u0621-\u064A]/.test(s))).toEqual([]);
  });
  it("the delete-data hint says جلسات الدخول", () => {
    expect(STRINGS.ar.deleteDataHint).toContain("جلسات الدخول");
  });
});
