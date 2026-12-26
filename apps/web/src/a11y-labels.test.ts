import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Source-level guards for A11Y-008 (icon-only buttons), A11Y-009 (input names), A11Y-011 (word language)
// and A11Y-012 (colour-only key on cipher cards). They read the component source, since the screens need a
// running room to render.
const src = (f: string) => readFileSync(new URL(`./${f}`, import.meta.url), "utf8");

describe("icon-only buttons have a name (A11Y-008)", () => {
  it("seen-jeem judge and wager buttons carry aria-label", () => {
    const text = src("seen-jeem.tsx");
    // The opening tag may contain "=>" in onClick, so match up to the ">" that precedes the icon.
    const icons = [...text.matchAll(/<button\b((?:(?!<\/button>)[\s\S])*?)>(✅|❌|−|\+)<\/button>/g)];
    expect(icons.length).toBeGreaterThan(0);
    const bare = icons.filter((m) => !/aria-label=/.test(m[1])).map((m) => m[0].slice(0, 90));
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
  it("each revealed or key card also shows a shape, so the key does not depend on colour", () => {
    const c = src("cipher.tsx");
    expect(c).toMatch(/<span className="cp-tag" aria-hidden="true">\{keyTag\(shown \?\? hint\)\}<\/span>/);
    expect(c).toMatch(/const keyTag = \(k: Key \| null\) =>/);
    expect(src("index.css")).toMatch(/\.cp-tag \{/);
  });
});

describe("the cipher board follows the reader's language (A11Y-031)", () => {
  it("the grid picks the English words and direction for English readers, and is not forced to RTL", () => {
    const c = src("cipher.tsx");
    expect(c).toMatch(/const list = lang === "en" \? v\.wordsEn : v\.words;/);
    expect(c).toMatch(/dir=\{lang === "en" \? "ltr" : "rtl"\}/);
    expect(c).not.toMatch(/className=\{`cp-grid \$\{big \? "big" : ""\}`\} dir="rtl"/);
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

describe("settings groups and reveal have semantics (A11Y-020)", () => {
  it("Choice and OptionGroup are labelled groups", () => {
    const ui = src("ui.tsx");
    expect(ui).toMatch(/className="choice"|<OptionGroup<T>/);
    expect(ui).toMatch(/className="og" role="group" aria-labelledby=\{id\}/);
  });
  it("Reveal says whether it is open and holds no block div inside the button", () => {
    const ui = src("ui.tsx");
    expect(ui).toMatch(/aria-expanded=\{open\}/);
    expect(ui).not.toMatch(/<button[^>]*>\s*\{open \? <div/);
  });
  it("the stepper value is announced when it changes", () => {
    expect(src("ui.tsx")).toMatch(/stepper-value" aria-live="polite"/);
  });
});

describe("results read in rank order and the rank keeps its digits (A11Y-027)", () => {
  it("podium DOM order is 1st, 2nd, 3rd, placed visually by CSS order", () => {
    expect(src("results.tsx")).toMatch(/const order = top\.filter\(Boolean\);/);
    const css = src("index.css");
    expect(css).toMatch(/\.podium-col\.place-1 \{ order: 2; \}/);
    expect(css).toMatch(/\.podium-col\.place-2 \{ order: 1; \}/);
    expect(css).toMatch(/\.podium-col\.place-3 \{ order: 3; \}/);
  });
  it("ranked rows wrap the rank in an LTR isolate", () => {
    expect(src("results.tsx")).toMatch(/<bdi dir="ltr">\{placeOf\(sorted, r\)\}\.<\/bdi>/);
  });
});

describe("drawing has a keyboard route (A11Y-010)", () => {
  it("the pad is focusable, named, and handles arrows, Space and Escape", () => {
    const d = src("drawing.tsx");
    expect(d).toMatch(/tabIndex=\{0\} role="application"/);
    expect(d).toMatch(/e\.key === " " \|\| e\.key === "Enter"/);
    expect(d).toMatch(/e\.key === "Escape"/);
    expect(d).toMatch(/ArrowLeft/);
  });
});

// Findings A11Y-003, 004, 005, 016–019, 021–023, 028: source guards for the App and screen changes.
// App screens live in App.tsx and, after the screens split, in screens/*.tsx.
const app = () => [src("App.tsx"), ...require("node:fs").readdirSync(new URL("./screens", import.meta.url)).map((f: string) => src("screens/" + f))].join("\n");
describe("live status and phase changes are announced (A11Y-003)", () => {
  // The words are the live region; the Reload button beside them (out-of-date page) stays out of it.
  it("the connection status is a status region", () => {
    expect(app()).toMatch(/className="status-text" role="status" aria-live="polite"/);
  });
  it("the game phase chip is a polite live region", () => {
    expect(src("game-ui.tsx")).toMatch(/className="chip" role="status" aria-live="polite"/);
  });
});
describe("host seat menu is a list of buttons with focus handling (A11Y-004)", () => {
  it("host rows are buttons inside list items, not role=button list items", () => {
    expect(app()).toMatch(/<button id=\{`seat-pick-\$\{p\.playerId\}`\}[^>]*aria-label=/);
  });
  it("focus moves into the sheet and back, and Escape closes it", () => {
    const a = app();
    expect(a).toMatch(/sheetHeading\.current\?\.focus\(\)/);
    expect(a).toMatch(/e\.key === "Escape"\) setPicked\(null\)/);
  });
});
describe("join code shows the box being typed into (A11Y-005)", () => {
  it("the current box is outlined while the input has focus", () => {
    expect(app()).toMatch(/focused && i === Math\.min\(code\.length, 3\) \? "current"/);
    expect(src("index.css")).toMatch(/\.code-box\.current \{ outline: 3px solid var\(--color-focus\)/);
  });
});
describe("sign-in and sign-up (A11Y-016, 018)", () => {
  it("the username rule is not an alert and is tied to its field", () => {
    expect(app()).not.toMatch(/id="su-user-err" className="field-error" role="alert"/);
    expect(app()).toMatch(/aria-describedby=\{invalidUser \? "su-user-err" : undefined\}/);
  });
  it("password hint and login error are linked to their fields; login fields are LTR", () => {
    const a = app();
    expect(a).toMatch(/aria-describedby="su-pass-hint"/);
    expect(a).toMatch(/id="su-pass-hint"/);
    expect(a).toMatch(/aria-describedby=\{error \? "login-error" : undefined\}/);
    expect(a).toMatch(/<input id="user"[^>]*dir="ltr"/);
  });
});
describe("names and language (A11Y-017, 019, 021)", () => {
  it("language buttons name their language and carry lang", () => {
    expect(app()).toMatch(/lang="en" aria-label="English"/);
    expect(app()).toMatch(/lang="ar" aria-label="العربية"/);
  });
  it("kick buttons name the player", () => {
    expect((app().match(/aria-label=\{fmt\(t\.kickName, \{ name: p\.name \}\)\}/g) || []).length).toBeGreaterThanOrEqual(2);
  });
  it("English room codes and the Google label are marked as English", () => {
    const a = app();
    expect(a).toMatch(/tv-code-tiles" dir="ltr" lang="en" role="group"/);
    expect(a).toMatch(/<span lang="en">Google<\/span>/);
    expect(a).toMatch(/code-boxes" dir="ltr" lang="en"/);
  });
});
describe("screens are titled and can be skipped to (A11Y-022, 023)", () => {
  it("the title names the screen", () => {
    const a = app();
    expect(a).toMatch(/if \(room\) document\.title = `\$\{t\.appName\} · \$\{room\[2\]\.toUpperCase\(\)\}`/);
    // Sign-in and the join page each have their own title (A11Y-022); the home page keeps the app name.
    expect(a).toMatch(/t\.titleSignIn/);
    expect(a).toMatch(/t\.titleJoin/);
  });
  it("app screens have one skip link, rendered outside the app, before every screen (A11Y-023, 029)", () => {
    const a = app();
    // The link lives in main.tsx; App.tsx must not add a second one, or keyboard users hit two per screen (A11Y-029).
    expect(a).not.toMatch(/className="skip-link"/);
    expect(src("main.tsx")).toMatch(/<SkipLink \/>\s*\n\s*<App \/>/);
    expect(a).toMatch(/<main id="main" className="shell"/);
  });
});
describe("Arabic typography (A11Y-028)", () => {
  it("Arabic text gets no negative tracking and the right line height", () => {
    const css = src("index.css");
    expect(css).toMatch(/:lang\(ar\) \.brand \{ letter-spacing: 0; \}/);
    expect(css).toMatch(/:lang\(ar\) body, :lang\(ar\) p \{ line-height: 1\.6; \}/);
  });
});
