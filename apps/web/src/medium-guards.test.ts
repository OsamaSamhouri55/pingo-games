import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Guards for Medium findings that live in markup, source text and the game packages. Each test reads the file the fix
// lives in and fails if the fix is removed. The screens need a running room to render, so these read the source.
const web = (p: string) => readFileSync(new URL(`./${p}`, import.meta.url), "utf8");
const repo = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), "utf8");

// Every .ts/.tsx/.js/.mjs file under a directory, skipping build output and test helpers.
function sources(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...sources(p));
    else if (/\.(ts|tsx|js|mjs)$/.test(name)) out.push(p);
  }
  return out;
}

describe("the app page loads nothing unverified (SCAN-001)", () => {
  const html = web("../index.html");
  it("has no external script", () => {
    expect(html).not.toMatch(/<script[^>]+src="https?:/);
  });
  it("has no external stylesheet", () => {
    expect(html).not.toMatch(/<link[^>]+rel="stylesheet"[^>]*href="https?:/);
  });
});

describe("no raw bidirectional control characters in source (SCAN-003)", () => {
  // Hidden bidi controls can change how code reads. Write them as \u escapes, as cipher.tsx does.
  const bidi = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/;
  const files = [...sources(join(__dirname, "..", "..", "..", "packages")), ...sources(__dirname)].filter((p) => !p.includes("node_modules") && !p.includes("/dist/"));
  it("the web app and the packages contain none", () => {
    const hits = files.filter((p) => bidi.test(readFileSync(p, "utf8")));
    expect(hits).toEqual([]);
  });
});

describe("analytics does not record sessions or replays (OPS-013)", () => {
  const analytics = web("lib/analytics.ts");
  it("does not load or enable session replay", () => {
    expect(analytics).not.toMatch(/sessionReplay|session-replay|recordSession/i);
  });
  it("keeps autocapture for page views and not for form input", () => {
    expect(analytics).toMatch(/autocapture:\s*\{/);
    expect(analytics).toMatch(/formInteractions:\s*false/);
  });
});

describe("saved games show the Mafia name for both Mafia modes (BIZ-005)", () => {
  const home = web("screens/home.tsx");
  it("maps the internal mafiaApp id to the Mafia name", () => {
    expect(home).toContain(`id === "mafiaApp" ? "mafia" : id`);
  });
});

describe("only the TV that holds the host role gets a Kick button (BIZ-009)", () => {
  const host = web("screens/host.tsx");
  it("the lobby kick button is shown only when this screen is the host", () => {
    expect(host).toMatch(/\{lobby\?\.hostId === me && <button[^>]*>/);
  });
});

describe("every game package follows the GameModule setup and act shape (ARCH-018)", () => {
  it("the engine declares the GameModule contract", () => {
    expect(repo("packages/engine/src/game-module.ts")).toMatch(/export interface GameModule</);
  });
  const packages = readdirSync(join(__dirname, "..", "..", "..", "packages", "games")).filter((n) => statSync(join(__dirname, "..", "..", "..", "packages", "games", n)).isDirectory());
  for (const pkg of packages) {
    it(`${pkg} exports setup and act taking one object`, () => {
      const src = repo(`packages/games/${pkg}/src/index.ts`);
      expect(src).toMatch(/export function setup\(\{/);
      expect(src).toMatch(/export function act\(\{/);
    });
  }
});
