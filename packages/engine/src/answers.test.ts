import { describe, expect, it } from "vitest";
import { levenshtein, matchAnswer, normaliseAnswer } from "./answers";

const entries = [
  { index: 0, spellings: ["إربد", "Irbid"] },
  { index: 1, spellings: ["الطفيلة", "Tafilah", "Tafila", "Tafileh"] },
  { index: 2, spellings: ["جرش", "Jerash", "Jarash"] },
  { index: 3, spellings: ["أبوظبي", "Abu Dhabi"] },
  { index: 4, spellings: ["كيا", "Kia"] },
];

describe("answer matching", () => {
  it("ignores hamza forms, ta marbuta, alef maqsura, tashkeel, tatweel and the article", () => {
    expect(normaliseAnswer("إربد")).toBe(normaliseAnswer("اربد"));
    expect(normaliseAnswer("الطفيلة")).toBe("طفيله");
    expect(normaliseAnswer("مُوسيقـــى")).toBe("موسيقي");
    expect(normaliseAnswer("The Pacific")).toBe("pacific");
  });
  it("matches answers, aliases and spacing differences", () => {
    expect(matchAnswer("اربد", entries)).toBe(0);
    expect(matchAnswer("طفيله", entries)).toBe(1);
    expect(matchAnswer("tafileh", entries)).toBe(1);
    expect(matchAnswer("ابو ظبي", entries)).toBe(3);
    expect(matchAnswer("  IRBID ", entries)).toBe(0);
  });
  it("allows one typo only in words of 5+ letters", () => {
    expect(matchAnswer("Jerach", entries)).toBe(2);
    expect(matchAnswer("Kio", entries)).toBe(-1);
    expect(matchAnswer("Jeraaach", entries)).toBe(-1);
    expect(levenshtein("kitten", "sitten")).toBe(1);
  });
  it("rejects empty input", () => {
    expect(matchAnswer("  ", entries)).toBe(-1);
  });
});
