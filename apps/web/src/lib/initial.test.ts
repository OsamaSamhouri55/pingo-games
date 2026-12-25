import { describe, expect, it } from "vitest";
import { initial } from "./initial";

describe("avatar initial", () => {
  it("keeps an emoji made of several code points whole", () => {
    expect(initial("👩‍💻 Layla")).toBe("👩‍💻");
    expect(initial("🇸🇦 Fahad")).toBe("🇸🇦");
    expect(initial("👍🏽 Sam")).toBe("👍🏽");
  });
  it("drops Arabic short-vowel marks from the letter", () => {
    expect(initial("مُحَمَّد")).toBe("م");
    expect(initial("عبدالرحمن بن عبدالله")).toBe("ع");
  });
  it("keeps a Latin letter with its accent", () => {
    expect(initial("Ángel")).toBe("Á");
    expect(initial("A\u0301ngel")).toBe("A\u0301");
  });
  it("ignores leading spaces and gives nothing for an empty name", () => {
    expect(initial("  Jo")).toBe("J");
    expect(initial("")).toBe("");
    expect(initial("   ")).toBe("");
  });
});
