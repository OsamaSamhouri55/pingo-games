/// <reference types="node" />
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dictionaryOf, inWordList, STARTER_WORDS } from "./dictionary";

// The full list is the public file (ARCH-024), read here as the server reads it.
const TEXT = readFileSync(fileURLToPath(new URL("../../../../apps/web/public/dictionary.txt", import.meta.url)), "utf8");
const words = TEXT.split("\n").filter(Boolean);
const has = (word: string, text: string = TEXT) => inWordList(word, text);
const DICTIONARY = dictionaryOf(TEXT);

describe("the word list (PERF-007)", () => {
  it("is sorted in code-unit order with no duplicates, which the bisection depends on", () => {
    // One assertion over the whole list: a per-word expect is too slow for 276,000 words.
    const unsorted = [];
    for (let i = 1; i < words.length; i++) if (!(words[i - 1] < words[i])) unsorted.push(i);
    expect(unsorted).toEqual([]);
  });

  it("finds every sampled word, and only those", () => {
    const set = new Set(words);
    for (let i = 0; i < words.length; i += 97) expect(has(words[i])).toBe(true);
    for (const w of ["ززز", "ا", "ييييي", "بيتبيت", "x"]) expect(has(w)).toBe(set.has(w));
  });

  it("handles one-character lines, where the middle of the text is a newline (a hang before the fix)", () => {
    const text = "a\nb\nc\n";
    for (const w of ["a", "b", "c"]) expect(has(w, text)).toBe(true);
    for (const w of ["0", "d", "aa", ""]) expect(has(w, text)).toBe(false);
    const short = "a\nb\n";
    expect(has("a", short)).toBe(true);
    expect(has("b", short)).toBe(true);
  });

  it("agrees with a Set on many random small lists, including one-character words", () => {
    let seed = 7;
    const rand = (n: number) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n);
    const alphabet = "abc";
    const probes: string[] = [""];
    for (let len = 1; len <= 3; len++) {
      for (let i = 0; i < 3 ** len; i++) {
        let w = "";
        for (let k = 0, x = i; k < len; k++, x = Math.floor(x / 3)) w = alphabet[x % 3] + w;
        probes.push(w);
      }
    }
    for (let trial = 0; trial < 300; trial++) {
      const set = new Set<string>();
      const count = 1 + rand(25);
      for (let i = 0; i < count; i++) set.add(probes[1 + rand(probes.length - 1)]);
      const sorted = [...set].sort((x, y) => (x < y ? -1 : x > y ? 1 : 0));
      const text = sorted.join("\n") + "\n";
      for (const p of probes) expect(has(p, text)).toBe(set.has(p));
    }
  });

  it("finds the first and last word", () => {
    expect(has(words[0])).toBe(true);
    expect(has(words[words.length - 1])).toBe(true);
  });

  it("the game's dictionary knows the starter words and the full list", () => {
    for (const w of STARTER_WORDS) expect(DICTIONARY.has(w)).toBe(true);
    expect(DICTIONARY.has(words[12345])).toBe(true);
    expect(DICTIONARY.has("ززز")).toBe(false);
  });
});

// ARCH-030: the word list is generated data with no tracked generator, so its properties are checked here instead:
// sorted (inWordList needs it), no duplicates, and only Arabic letters, one word per line.
describe("the word list file (ARCH-030)", () => {
  it("is sorted, has no duplicates, and holds only Arabic letters", () => {
    let sorted = true;
    for (let i = 1; i < words.length; i++) if (words[i - 1] > words[i]) { sorted = false; break; }
    expect(sorted).toBe(true);
    expect(new Set(words).size).toBe(words.length);
    const notArabic = words.filter((w) => !/^[\u0621-\u064A]+$/.test(w));
    expect(notArabic).toEqual([]);
  });
});
