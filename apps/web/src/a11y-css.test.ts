import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Stylesheet contracts for A11Y-006 (phone tap targets, 48 px rule) and A11Y-013 (TV text, 20 px floor).
// The last rule for a selector wins, as in the cascade.
// The top bar's rules are in styles/topbar.css, which the bundle loads before index.css; read them in that order.
const css = ["./styles/topbar.css", "./index.css"].map((f) => readFileSync(new URL(f, import.meta.url), "utf8")).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");

// Rules whose selector list contains `selector` exactly (".a, .b { }" counts for both).
function lastValue(selector: string, prop: string): number | undefined {
  let found: number | undefined;
  for (const m of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const selectors = m[1].split(",").map((x) => x.trim().replace(/\s+/g, " "));
    if (!selectors.includes(selector)) continue;
    const d = m[2].match(new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*(\\d+(?:\\.\\d+)?)px`));
    if (d) found = Number(d[1]);
  }
  return found;
}

describe("phone tap targets reach 48 px (A11Y-006)", () => {
  const targets: [string, string[]][] = [
    [".topbar .session-out", ["min-height", "height"]],
    [".topbar .session", ["min-height", "height"]],
    [".icon-btn", ["min-height", "height"]],
    [".linklike", ["min-height"]],
    [".pen-dot", ["min-height", "height"]],
    [".land-faq summary", ["min-height"]],
    [".draw-tools .tool", ["min-height"]],
  ];
  for (const [sel, props] of targets) {
    it(`${sel}`, () => {
      const values = props.map((p) => lastValue(sel, p)).filter((v): v is number => v !== undefined);
      expect(values.length, `${sel} has a size`).toBeGreaterThan(0);
      expect(Math.max(...values), sel).toBeGreaterThanOrEqual(48);
    });
  }
  // The buttons fill the segment's content box, which is 2 px smaller on each side for the border.
  it("language toggle buttons get 48 px: the segment is 52 px with its 2 px border", () => {
    expect(lastValue(".seg", "height")).toBeGreaterThanOrEqual(52);
  });
});

describe("TV text reaches 20 px (A11Y-013)", () => {
  const tvText = [".tv .chip", ".tv-player .tag", ".tv .og-sub", ".tv .qr-card figcaption", ".tv .status", ".tv-player .small-btn", ".tv .setting-note", ".tv .share-note", ".tv .og-label", ".tv .stepper-label"];
  for (const sel of tvText) {
    it(sel, () => {
      expect(lastValue(sel, "font-size"), sel).toBeGreaterThanOrEqual(20);
    });
  }
});
