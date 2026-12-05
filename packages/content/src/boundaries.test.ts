/// <reference types="node" />
// ARCH-032: game rule packages must not import another game package. Shared banks live in @pingo/content.
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const GAMES = join(__dirname, "../../games");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return sourceFiles(p);
    return /\.tsx?$/.test(name) && !/\.test\./.test(name) ? [p] : [];
  });
}

describe("package boundaries (ARCH-032)", () => {
  it("no game package imports another game package", () => {
    const offending: string[] = [];
    for (const pkg of readdirSync(GAMES)) {
      const own = `@pingo/game-${pkg}`;
      for (const file of sourceFiles(join(GAMES, pkg, "src"))) {
        const text = readFileSync(file, "utf8");
        for (const m of text.matchAll(/from\s+["'](@pingo\/game-[^"'/]+)/g)) {
          if (m[1] !== own) offending.push(`${file.replace(GAMES + "/", "")} -> ${m[1]}`);
        }
      }
    }
    expect(offending).toEqual([]);
  });
});
