import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Regression guard for A11Y-002 (text colours) and A11Y-015 (control boundaries), read from the generated tokens.
const css = readFileSync(new URL("./styles/tokens.css", import.meta.url), "utf8");

function block(selector: RegExp): Record<string, string> {
  const start = css.search(selector);
  if (start < 0) throw new Error(`no block for ${selector}`);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));
}

const lum = (hex: string) => {
  const c = hex.slice(1).match(/../g)!.map((h) => parseInt(h, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const light = block(/:root\s*\{/);
const dark = block(/:root\[data-theme="dark"\]\s*\{/);

describe("light theme text and control colours (A11Y-002, A11Y-015)", () => {
  it("accent text reaches 4.5:1 on the page and the surface", () => {
    expect(ratio(light["color-accent-text"], light["color-bg"])).toBeGreaterThanOrEqual(4.5);
    expect(ratio(light["color-accent-text"], light["color-surface"])).toBeGreaterThanOrEqual(4.5);
  });
  it("every team text shade reaches 4.5:1 on the page", () => {
    for (let i = 1; i <= 10; i++) {
      expect(ratio(light[`color-team-${i}-text`], light["color-bg"]), `team ${i}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("selectable control boundaries reach 3:1 on the surface and the page", () => {
    expect(ratio(light["color-control-border"], light["color-surface"])).toBeGreaterThanOrEqual(3);
    expect(ratio(light["color-control-border"], light["color-bg"])).toBeGreaterThanOrEqual(3);
  });
});

describe("dark theme text and control colours (A11Y-002, A11Y-015)", () => {
  it("team text shades reach 4.5:1 on the surface", () => {
    for (let i = 1; i <= 10; i++) {
      expect(ratio(dark[`color-team-${i}-text`], dark["color-surface"]), `team ${i}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("control boundaries reach 3:1 on the surface and the page", () => {
    expect(ratio(dark["color-control-border"], dark["color-surface"])).toBeGreaterThanOrEqual(3);
    expect(ratio(dark["color-control-border"], dark["color-bg"])).toBeGreaterThanOrEqual(3);
  });
  // F11: the hard shadow under buttons is decoration, so it has no WCAG minimum, but it must not vanish into the dark page.
  it("the hard shadow shows on the dark page and the dark surface", () => {
    const start = css.search(/:root\[data-theme="dark"\]\s*\{/);
    const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
    const shadow = /--shadow-hard:[^;]*?(#[0-9A-Fa-f]{6})/.exec(body)?.[1];
    expect(shadow, "dark theme sets --shadow-hard").toBeDefined();
    expect(ratio(shadow!, dark["color-bg"])).toBeGreaterThanOrEqual(1.5);
    expect(ratio(shadow!, dark["color-surface"])).toBeGreaterThanOrEqual(1.5);
  });
});

// Pingo's speech bubble on the TV keeps its linen fill in every theme, so its words and border need an ink that stays dark.
// The TV starts in the dark theme, where the theme's text colour is the linen itself.
describe("Pingo's speech bubble", () => {
  const bubble = readFileSync(new URL("./pingo-host/bubble/bubble.css", import.meta.url), "utf8");
  const rule = (selector: string) => {
    const at = bubble.indexOf(`${selector} {`);
    if (at < 0) throw new Error(`no rule for ${selector}`);
    return bubble.slice(bubble.indexOf("{", at) + 1, bubble.indexOf("}", at));
  };
  const tokenOf = (property: string, body: string) => {
    const name = new RegExp(`(?:^|;)\\s*${property}:[^;]*var\\(--([\\w-]+)\\)`).exec(body)?.[1];
    if (!name) throw new Error(`no colour token for ${property}`);
    return name;
  };
  for (const [name, theme] of [["light", light], ["dark", dark]] as const) {
    it(`its words reach 4.5:1 and its border 3:1 on its fill, in the ${name} theme`, () => {
      const body = rule(".pingo-bubble");
      const fill = theme[tokenOf("background", body)];
      expect(ratio(theme[tokenOf("color", body)], fill), "words").toBeGreaterThanOrEqual(4.5);
      expect(ratio(theme[tokenOf("border", body)], fill), "border").toBeGreaterThanOrEqual(3);
      const tail = rule(".pingo-bubble::after");
      expect(ratio(theme[tokenOf("border-inline-end", tail)], theme[tokenOf("background", tail)]), "tail edge").toBeGreaterThanOrEqual(3);
      expect(ratio(theme[tokenOf("border-bottom", tail)], theme[tokenOf("background", tail)]), "tail edge").toBeGreaterThanOrEqual(3);
    });
  }
});
