import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// F10: the card and the default button take their padding from the spacing scale (--space-5, 24 px),
// not one-off pixel values. The first rule for the bare selector is the base rule.
const css = readFileSync(new URL("./index.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const tokens = readFileSync(new URL("./styles/tokens.css", import.meta.url), "utf8");

function baseRule(selector: string): string {
  for (const m of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    if (m[1].trim() === selector) return m[2];
  }
  throw new Error(`no base rule for ${selector}`);
}

describe("card and button padding come from the spacing scale (F10)", () => {
  it("--space-5 is 24 px", () => {
    expect(tokens).toMatch(/--space-5:\s*24px;/);
  });
  it(".card pads with --space-5 on every side", () => {
    expect(baseRule(".card")).toMatch(/(?:^|[;\s])padding:\s*var\(--space-5\)\s*;/);
  });
  // A label that wraps to two lines needs room above and below it: 8 px of padding and a 1.3 line height. One line
  // still sits in the 56 px minimum height.
  it("button pads its sides with --space-5 and its top and bottom with --space-2", () => {
    expect(baseRule("button")).toMatch(/(?:^|[;\s])padding:\s*var\(--space-2\) var\(--space-5\)\s*;/);
    expect(baseRule("button")).toMatch(/(?:^|[;\s])line-height:\s*1\.3\s*;/);
  });
  // The seat sheet is a card of full-width buttons that carry a player's name ("Kick <name>"). With 24 px card
  // padding a 20-character name wrapped to two lines on a 320 or 360 px phone, so the sheet keeps 16 px.
  it(".seat-sheet pads with --space-4, after the .card rule so it wins", () => {
    expect(baseRule(".seat-sheet")).toMatch(/(?:^|[;\s])padding:\s*var\(--space-4\)\s*;/);
    expect(css.indexOf(".seat-sheet {")).toBeGreaterThan(css.indexOf(".card {"));
  });
});
