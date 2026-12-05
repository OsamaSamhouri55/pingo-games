// SCAN-002/003: source files must not contain bidi control characters as literals. Write them as \u escapes,
// so a reviewer can see them and an editor cannot hide them (Trojan Source).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const BIDI = /[\u202A-\u202E\u2066-\u2069\u200E\u200F]/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === "node_modules" ? [] : sourceFiles(p);
    return /\.(ts|tsx)$/.test(name) ? [p] : [];
  });
}

describe("source text", () => {
  it("has no literal bidi control characters", () => {
    const hits = sourceFiles(join(__dirname)).flatMap((f) =>
      readFileSync(f, "utf8").split("\n").flatMap((line, i) => (BIDI.test(line) ? [`${f}:${i + 1}`] : [])),
    );
    expect(hits).toEqual([]);
  });
});
