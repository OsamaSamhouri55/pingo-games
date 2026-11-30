import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// PERF-002: the question bank (seen-jeem packs) must not load on the landing page. Static value imports of the
// game packages from the screens would pull it into the entry chunk, so those screens may only use type imports
// or the zod-free categories entry, and board quiz's playable list loads on demand.
const screens = ["board-quiz.tsx", "seen-jeem.tsx", "games.tsx"];
describe("question bank stays out of the entry chunk", () => {
  for (const f of screens) {
    it(`${f} has no static value import of the game packages`, () => {
      const src = readFileSync(join(__dirname, f), "utf8");
      const valueImports = src.split("\n").filter((l) => /^import\s+(?!type\b)/.test(l) && /@pingo\/game-(seen-jeem|board-quiz)"/.test(l));
      expect(valueImports).toEqual([]);
    });
  }
});
