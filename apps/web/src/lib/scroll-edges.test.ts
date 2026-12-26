// The Letters board is wider than a phone and scrolls sideways (A11Y-007). The side that hides squares fades out, so the
// board reads as going on past the edge. hiddenSides() says which physical sides hide content.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { hiddenSides } from "./scroll-edges";

describe("hiddenSides", () => {
  // A 390 px phone: the board is 408 px wide in a 350 px box, so 58 px can scroll.
  const box = { scrollWidth: 408, clientWidth: 350 };

  it("an RTL board at its start hides squares on the left only", () => {
    expect(hiddenSides({ ...box, scrollLeft: 0, rtl: true })).toBe("left");
  });

  it("an RTL board scrolled to its end hides squares on the right only (RTL scrollLeft runs from 0 down to -max)", () => {
    expect(hiddenSides({ ...box, scrollLeft: -58, rtl: true })).toBe("right");
  });

  it("part way along, both sides hide squares", () => {
    expect(hiddenSides({ ...box, scrollLeft: -20, rtl: true })).toBe("left right");
    expect(hiddenSides({ ...box, scrollLeft: 20, rtl: false })).toBe("left right");
  });

  it("an LTR box runs the other way", () => {
    expect(hiddenSides({ ...box, scrollLeft: 0, rtl: false })).toBe("right");
    expect(hiddenSides({ ...box, scrollLeft: 58, rtl: false })).toBe("left");
  });

  it("a board that fits (the TV, a tablet) has nothing hidden", () => {
    expect(hiddenSides({ scrollWidth: 600, clientWidth: 600, scrollLeft: 0, rtl: true })).toBeNull();
  });

  it("ignores sub-pixel leftovers from zoom and rounding", () => {
    expect(hiddenSides({ scrollWidth: 350.5, clientWidth: 350, scrollLeft: 0, rtl: true })).toBeNull();
    expect(hiddenSides({ ...box, scrollLeft: -57.6, rtl: true })).toBe("right");
  });
});

describe("the board's edge fade", () => {
  const css = readFileSync(fileURLToPath(new URL("../index.css", import.meta.url)), "utf8");

  it("masks the board only while it scrolls, and fades each hidden side", () => {
    expect(css).toMatch(/\.lt-grid\[data-scroll\][^{]*\{[^}]*mask-image:/);
    expect(css).toMatch(/\.lt-grid\[data-scroll~="left"\][^{]*\{[^}]*--lt-fade-left:/);
    expect(css).toMatch(/\.lt-grid\[data-scroll~="right"\][^{]*\{[^}]*--lt-fade-right:/);
  });

  it("still fades in browsers without @property, such as older iPhones: each fade width falls back to 0px", () => {
    expect(css).not.toMatch(/var\(--lt-fade-(left|right)\)/);
    expect(css).toMatch(/mask-image: linear-gradient\([^;]*var\(--lt-fade-left, 0px\)[^;]*var\(--lt-fade-right, 0px\)/);
  });

  it("does not animate the fade for people who ask for less motion", () => {
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{\s*\.lt-grid\[data-scroll\]\s*\{\s*transition: none/);
  });
});
