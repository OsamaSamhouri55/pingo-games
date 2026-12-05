/// <reference types="node" />
// ARCH-011: saved_games.ended_at holds milliseconds (ADR 0002, the web app reads it as ms). The column's DEFAULT is still
// seconds (unixepoch()), and changing it needs a table rebuild (owner decision). Until then, every insert must pass
// ended_at itself, so the default is never used.
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const SRC = join(__dirname);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return sourceFiles(p);
    return /\.ts$/.test(name) && !/\.test\./.test(name) ? [p] : [];
  });
}

describe("saved_games time unit (ARCH-011)", () => {
  it("every insert into saved_games passes ended_at, so the seconds default is never used", () => {
    const inserts: string[] = [];
    for (const f of sourceFiles(SRC)) {
      const text = readFileSync(f, "utf8");
      for (const m of text.matchAll(/INSERT\s+(?:OR\s+\w+\s+)?INTO\s+saved_games\s*\(([^)]*)\)/g)) {
        inserts.push(`${f.replace(SRC + "/", "")}: ${m[1].trim()}`);
        expect(m[1], f).toMatch(/\bended_at\b/);
      }
    }
    expect(inserts.length).toBeGreaterThan(0);
  });
});
