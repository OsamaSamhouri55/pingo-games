// A11Y-025: Arabic text shows Arabic-Indic digits; English keeps Western digits.
import { describe, expect, it } from "vitest";
import { fmt } from "./ui";

describe("numerals in filled-in text", () => {
  it("uses Arabic-Indic digits in Arabic and Western digits in English", () => {
    expect(fmt("الفريق {n}", { n: 2 })).toBe("الفريق ٢");
    expect(fmt("اختر 6 فئات ({n}/6)", { n: 3 })).toBe("اختر ٦ فئات (٣/٦)");
    expect(fmt("Team {n}", { n: 2 })).toBe("Team 2");
  });
});
