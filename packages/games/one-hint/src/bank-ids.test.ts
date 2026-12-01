// ARCH-007: a secret word is remembered by its stable id, not its English text.
import { describe, expect, it } from "vitest";
import { WORDS } from "./words";
import { wordKey, seenWordKeys } from "./index";

describe("one hint words (ARCH-007)", () => {
  it("every word has its own id", () => {
    expect(WORDS.every((w) => typeof w.id === "string" && w.id.length > 0)).toBe(true);
    expect(new Set(WORDS.map((w) => w.id)).size).toBe(WORDS.length);
  });
  it("editing the English text does not change the key", () => {
    expect(wordKey({ ...WORDS[0], en: "an edited word" })).toBe(wordKey(WORDS[0]));
  });
  it("a word seen under the old English-text key still counts as seen", () => {
    const legacy = new Set(["hint:" + WORDS[0].en]);
    expect(seenWordKeys(legacy).has(wordKey(WORDS[0]))).toBe(true);
  });
  it("a word saved without an id (a game running at deploy) keys by its English text", () => {
    expect(wordKey({ ar: "x", en: "old word" } as unknown as (typeof WORDS)[number])).toBe("hint:old word");
  });
});
