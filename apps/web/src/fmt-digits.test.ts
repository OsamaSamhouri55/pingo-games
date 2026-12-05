// A11Y-025: Arabic text shows Arabic-Indic digits; English keeps Western digits.
import { describe, expect, it } from "vitest";
import { fmt, num } from "./ui";

describe("numerals in filled-in text", () => {
  it("uses Arabic-Indic digits in Arabic and Western digits in English", () => {
    expect(fmt("الفريق {n}", { n: 2 })).toBe("الفريق ٢");
    expect(fmt("اختر 6 فئات ({n}/6)", { n: 3 })).toBe("اختر ٦ فئات (٣/٦)");
    expect(fmt("Team {n}", { n: 2 })).toBe("Team 2");
  });
});

describe("numbers on screen", () => {
  it("shows Arabic-Indic digits in Arabic and Western digits in English", () => {
    expect(num(12, { appName: "بينجو" })).toBe("١٢");
    expect(num(12, { appName: "Pingo" })).toBe("12");
  });
});

describe("countdown clock", () => {
  it("shows m:ss with Arabic-Indic digits in Arabic and Western digits in English", async () => {
    const { clockText } = await import("./ui");
    expect(clockText(75_000, { appName: "بينجو" })).toBe("١:١٥");
    expect(clockText(75_000, { appName: "Pingo" })).toBe("1:15");
    expect(clockText(0, { appName: "Pingo" })).toBe("0:00");
  });
});
