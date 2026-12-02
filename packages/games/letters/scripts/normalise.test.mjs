// ARCH-030: the normalisation rules from NOTICE.md (diacritics removed; alef variants to bare alef; ta marbuta to ha;
// alef maqsura and hamza-on-ya to ya; hamza-on-waw to waw; words with any other character dropped).
import { describe, expect, it } from "vitest";
import { normalise } from "./normalise.mjs";

describe("dictionary normalisation (NOTICE.md)", () => {
  it("removes diacritics and tatweel", () => {
    expect(normalise("مُتَّخِذٌ")).toBe("متخذ");
    expect(normalise("كتــاب")).toBe("كتاب");
  });
  it("maps the alef variants to bare alef", () => {
    expect(normalise("أكل")).toBe("اكل");
    expect(normalise("إبل")).toBe("ابل");
    expect(normalise("آتي")).toBe("اتي");
    expect(normalise("ٱستقبل")).toBe("استقبل");
  });
  it("maps ta marbuta to ha, and alef maqsura and hamza-on-ya to ya", () => {
    expect(normalise("مدرسة")).toBe("مدرسه");
    expect(normalise("هدى")).toBe("هدي");
    expect(normalise("شيئ")).toBe("شيي");
  });
  it("maps hamza-on-waw to waw", () => {
    expect(normalise("مؤمن")).toBe("مومن");
  });
  it("drops words with any other character", () => {
    expect(normalise("abc")).toBeNull();
    expect(normalise("حاسب2")).toBeNull();
    expect(normalise("")).toBeNull();
  });
});
