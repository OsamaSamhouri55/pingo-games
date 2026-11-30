import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Source-level guards for A11Y-008 (icon-only buttons), A11Y-009 (input names), A11Y-011 (word language)
// and A11Y-012 (colour-only key on cipher cards). They read the component source, since the screens need a
// running room to render.
const src = (f: string) => readFileSync(new URL(`./${f}`, import.meta.url), "utf8");

describe("icon-only buttons have a name (A11Y-008)", () => {
  it("seen-jeem judge and wager buttons carry aria-label", () => {
    const text = src("seen-jeem.tsx");
    const bare = text.split("\n").filter((l) => /<button[^>]*>(✅|❌|−|\+)<\/button>/.test(l) && !/aria-label=/.test(l));
    expect(bare, bare.join("\n")).toEqual([]);
  });
});

describe("text inputs have an accessible name (A11Y-009)", () => {
  for (const f of ["charades.tsx", "drawing.tsx", "word-chain.tsx", "one-hint.tsx", "who-am-i.tsx", "five-right.tsx", "fill-the-list.tsx", "games.tsx"]) {
    it(f, () => {
      const inputs = [...src(f).matchAll(/<input[\s\S]*?\/>/g)].map((m) => m[0]).filter((tag) => /placeholder=/.test(tag));
      const unnamed = inputs.filter((tag) => !/aria-label=/.test(tag));
      expect(unnamed.map((t) => t.slice(0, 80)), f).toEqual([]);
    });
  }
});

describe("the word follows the reader's language (A11Y-011)", () => {
  for (const f of ["drawing.tsx", "charades.tsx"]) {
    it(f, () => {
      expect(src(f)).not.toMatch(/word\.ar\}/);
      expect(src(f)).not.toMatch(/word\.ar\b(?!\s*\w)/);
    });
  }
});

describe("cipher cards say their key in words (A11Y-012)", () => {
  it("Board labels each revealed or key card with the key name", () => {
    expect(src("cipher.tsx")).toMatch(/aria-label=\{shown \|\| hint \? `\$\{w\} · \$\{keyName\(shown \?\? hint, t\)\}`/);
  });
});

describe("Letters board squares are named and at least 26 px (A11Y-007)", () => {
  it("every square button has an aria-label with its row, column and letter or empty", () => {
    const text = src("letters.tsx");
    expect(text).toMatch(/aria-label=\{name\}/);
    expect(text).toMatch(/fmt\(t\.ltCellName, \{ r: r \+ 1, c: c \+ 1 \}\)/);
    expect(text).toMatch(/shown \?\? t\.ltCellEmpty/);
  });
  it("the grid uses a 26 px minimum column and scrolls sideways", () => {
    expect(src("letters.tsx")).toMatch(/repeat\(\$\{SIZE\}, minmax\(26px, 1fr\)\)/);
    const css = src("index.css");
    expect(css).toMatch(/\.lt-grid \{[^}]*overflow-x: auto/);
  });
});
