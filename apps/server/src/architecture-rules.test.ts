/// <reference types="node" />
// ARCH-034: the layering rules hold by test, not by convention.
// The engine and the game packages are pure TypeScript (CLAUDE.md, PLAN section 2): no DOM, no Cloudflare APIs,
// no React, no Node built-ins, and no Math.random (games use the seeded RNG).
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(__dirname, "../../..");
const PURE_ROOTS = [join(ROOT, "packages/engine/src"), ...readdirSync(join(ROOT, "packages/games")).map((g) => join(ROOT, "packages/games", g, "src"))];

const FORBIDDEN_IMPORTS = [/^react(-dom)?(\/|$)/, /^@cloudflare\//, /^cloudflare:/, /^node:/, /^(fs|path|crypto|os)$/, /^@pingo\/web/];
const FORBIDDEN_CODE = [/\bMath\.random\b/, /\b(document|window|localStorage|sessionStorage|navigator)\./];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return sourceFiles(p);
    return /\.tsx?$/.test(name) && !/\.test\./.test(name) ? [p] : [];
  });
}

// Source with comments removed, so a comment that mentions Math.random does not count.
function code(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
}

describe("architecture rules (ARCH-034)", () => {
  const files = PURE_ROOTS.flatMap((d) => sourceFiles(d));

  it("finds the pure source it is meant to check", () => {
    expect(files.length).toBeGreaterThan(30);
  });

  it("imports no DOM, Cloudflare, React or Node module", () => {
    const bad: string[] = [];
    for (const f of files) {
      for (const m of code(readFileSync(f, "utf8")).matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) {
        if (FORBIDDEN_IMPORTS.some((re) => re.test(m[1]))) bad.push(`${f.replace(ROOT + "/", "")}: ${m[1]}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("uses no Math.random and no browser globals in code", () => {
    const bad: string[] = [];
    for (const f of files) {
      const text = code(readFileSync(f, "utf8"));
      for (const re of FORBIDDEN_CODE) if (re.test(text)) bad.push(`${f.replace(ROOT + "/", "")}: ${re}`);
    }
    expect(bad).toEqual([]);
  });
});

// ARCH-039: the shared package is the wire contract, not a game dependency; light.ts stays free of the zod schemas in
// index.ts; and the server never imports the web app.
describe("shared, games and the server (ARCH-039)", () => {
  it("games and the engine do not import @pingo/shared", () => {
    const bad: string[] = [];
    for (const f of PURE_ROOTS.flatMap((d) => sourceFiles(d))) {
      for (const m of code(readFileSync(f, "utf8")).matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) {
        if (m[1] === "@pingo/shared" || m[1].startsWith("@pingo/shared/")) bad.push(`${f.replace(ROOT + "/", "")}: ${m[1]}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("light.ts has no value import from ./index (that would pull zod into the phone bundle)", () => {
    const light = code(readFileSync(join(ROOT, "packages/shared/src/light.ts"), "utf8"));
    // A value import or re-export of ./index. "import type" is erased at build time, so it is allowed.
    const valueFromIndex = /(?:import|export)\s+(?!type\s)[\s\S]*?from\s+["']\.\/index(?:\.ts)?["']/;
    expect(light).not.toMatch(valueFromIndex);
  });

  it("the server does not import the web app", () => {
    const bad: string[] = [];
    for (const f of sourceFiles(join(__dirname))) {
      for (const m of code(readFileSync(f, "utf8")).matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) {
        if (/@pingo\/web|apps\/web/.test(m[1])) bad.push(`${f.replace(ROOT + "/", "")}: ${m[1]}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

// ARCH-002 (ADR 0003, step 1): the Room does not branch on a game id. A game declares what it needs on its adapter.
describe("the Room has no per-game branches (ARCH-002)", () => {
  it("room.ts does not compare the game id to a literal", () => {
    const room = readFileSync(join(__dirname, "room.ts"), "utf8");
    expect(room).not.toMatch(/game\.id === "/);
    expect(room).not.toMatch(/msg\.game === "/);
  });
});

// ARCH-002 (ADR 0003, step 5): the Room is the only module that composes the others. The helpers it uses (socket, lobby,
// the game runner, the shared keys) must not import it back, and no game package may import the server.
describe("the Room's helper modules and the game packages (ARCH-002)", () => {
  const ROOM_HELPERS = ["socket.ts", "lobby.ts", "game-runner.ts", "room-keys.ts"];
  for (const file of ROOM_HELPERS) {
    it(`${file} does not import room.ts`, () => {
      const text = readFileSync(join(__dirname, file), "utf8");
      expect(text).not.toMatch(/from\s+["']\.\/room(\.ts)?["']/);
    });
  }
  it("no game package imports the server", () => {
    const offenders = sourceFiles(join(ROOT, "packages/games")).filter((f) =>
      /from\s+["'](@pingo\/server|.*apps\/server)/.test(readFileSync(f, "utf8")));
    expect(offenders).toEqual([]);
  });
});
