import { describe, expect, it } from "vitest";
import { ARABIC_WORDS_RAW } from "./arabic-words-data";
import { DICTIONARY, inWordList, STARTER_WORDS } from "./dictionary";

const words = ARABIC_WORDS_RAW.split("\n").filter(Boolean);

describe("the word list (PERF-007)", () => {
  it("is sorted in code-unit order with no duplicates, which the bisection depends on", () => {
    for (let i = 1; i < words.length; i++) expect(words[i - 1] < words[i]).toBe(true);
  });

  it("finds every sampled word, and only those", () => {
    const set = new Set(words);
    for (let i = 0; i < words.length; i += 97) expect(inWordList(words[i])).toBe(true);
    for (const w of ["ززز", "ا", "ييييي", "بيتبيت", "x"]) expect(inWordList(w)).toBe(set.has(w));
  });

  it("finds the first and last word", () => {
    expect(inWordList(words[0])).toBe(true);
    expect(inWordList(words[words.length - 1])).toBe(true);
  });

  it("the game's dictionary knows the starter words and the full list", () => {
    for (const w of STARTER_WORDS) expect(DICTIONARY.has(w)).toBe(true);
    expect(DICTIONARY.has(words[12345])).toBe(true);
    expect(DICTIONARY.has("ززز")).toBe(false);
  });
});
