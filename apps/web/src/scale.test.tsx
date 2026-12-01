import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ScaleLine } from "./scale";

// A11Y-001: the words are laid out with flex (so they follow the page direction), so the markers must
// use logical positioning too. A physical `left: %` puts the 0% marker under the wrong word in Arabic.
describe("The Scale: markers follow the page direction (A11Y-001)", () => {
  it("places each marker with a logical start offset, not a physical left", () => {
    const html = renderToStaticMarkup(
      <ScaleLine left="a" right="b" marks={[{ at: 0, colour: "red" }, { at: 70, colour: "blue" }]} />,
    );
    expect(html).toContain("--at:0%");
    expect(html).toContain("--at:70%");
    expect(html).not.toMatch(/left:\s*\d/);
  });

  // A11Y-012 follow-up: a marker with no label must not be an unnamed image (axe role-img-alt).
  it("a marker without a label is not given role=img", () => {
    const html = renderToStaticMarkup(<ScaleLine left="a" right="b" marks={[{ at: 10, colour: "red" }]} />);
    expect(html).not.toContain("role=\"img\"");
  });

  it("every phone reveal marker is labelled with its team", () => {
    const src = readFileSync(new URL("./scale.tsx", import.meta.url), "utf8");
    const phone = src.slice(src.indexOf("export function ScalePhone"));
    expect(phone).toMatch(/reveal\.marks\.map\(\(m\) => \(\{ at: m\.position, colour: [^}]+label: /);
  });

  it("the stylesheet positions .scale-mark from the inline start edge", () => {
    const css = readFileSync(new URL("./index.css", import.meta.url), "utf8");
    const rule = css.match(/\.scale-mark\s*\{[^}]*\}/)?.[0] ?? "";
    expect(rule).toContain("inset-inline-start: var(--at)");
    expect(rule).toContain("margin-inline-start: -7px");
    expect(rule).not.toMatch(/\bleft\s*:/);
    expect(rule).not.toMatch(/margin-left/);
  });
});
