import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Guards for Low accessibility findings. Each test reads the component source, since the screens need a running room to
// render. A test fails if the fix is removed.
const web = (p: string) => readFileSync(new URL(`./${p}`, import.meta.url), "utf8");

describe("sign-in and sign-up fields are tied to their hint and error (A11Y-018)", () => {
  const account = web("screens/account.tsx");
  it("the sign-up password input is described by its hint", () => {
    expect(account).toMatch(/id="su-pass"[^>]*aria-describedby="su-pass-hint"/s);
    expect(account).toContain('id="su-pass-hint"');
  });
  it("the login password input is described by the error and marked invalid", () => {
    expect(account).toMatch(/id="pass"[^>]*aria-describedby=\{error \? "login-error" : undefined\}/s);
    expect(account).toMatch(/id="pass"[^>]*aria-invalid=\{!!error\}/s);
    expect(account).toContain('id="login-error"');
  });
  it("login and sign-up fields are left-to-right", () => {
    expect(account).toMatch(/id="user"[^>]*dir="ltr"/s);
    expect(account).toMatch(/id="pass"[^>]*dir="ltr"/s);
  });
});

describe("English words and room codes carry their language (A11Y-021)", () => {
  it("the Google sign-in word is marked English", () => {
    expect(web("screens/account.tsx")).toContain('<span lang="en">Google</span>');
  });
  it("the phone join code boxes are marked English", () => {
    expect(web("screens/join.tsx")).toMatch(/className="code-boxes" dir="ltr" lang="en"/);
  });
  it("the TV room code tiles are marked English and named as a group", () => {
    expect(web("screens/host.tsx")).toMatch(/className="tv-code-tiles" dir="ltr" lang="en" role="group"/);
  });
});

describe("repeated names are told apart (A11Y-019)", () => {
  const host = web("screens/host.tsx");
  it("each TV Kick button is named after its player", () => {
    expect(host).toMatch(/className="danger" aria-label=\{fmt\(t\.kickName, \{ name: p\.name \}\)\}/);
    expect(host).toMatch(/className="ghost small-btn" aria-label=\{fmt\(t\.kickName, \{ name: p\.name \}\)\}/);
  });
  it("the game picker cards are not toggle buttons", () => {
    const games = web("games.tsx");
    const card = games.match(/<button[^>]*className="picker-card"[^>]*>/);
    expect(card).not.toBeNull();
    expect(card?.[0]).not.toContain("aria-pressed");
  });
});
