// ARCH-039: the web imports the shared package only through its zod-free entry (PERF-006, CLAUDE.md), and never the server.
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const SRC = __dirname;
const IMPORT = /(?:from|import)\s*\(?\s*["']([^"']+)["']/g;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return sourceFiles(p);
    return /\.tsx?$/.test(name) ? [p] : [];
  });
}

const specs = (file: string) => [...readFileSync(file, "utf8").matchAll(IMPORT)].map((m) => m[1]);

describe("web architecture rules (ARCH-039)", () => {
  const files = sourceFiles(SRC);

  it("finds the web source it is meant to check", () => {
    expect(files.length).toBeGreaterThan(50);
  });

  it("imports @pingo/shared only through its /light entry", () => {
    const bad: string[] = [];
    let seen = 0;
    for (const f of files) {
      for (const spec of specs(f)) {
        if (spec !== "@pingo/shared" && !spec.startsWith("@pingo/shared/")) continue;
        seen++;
        if (spec !== "@pingo/shared/light") bad.push(`${f.replace(SRC + "/", "")}: ${spec}`);
      }
    }
    expect(seen).toBeGreaterThan(0);
    expect(bad).toEqual([]);
  });

  it("never imports the server", () => {
    const bad: string[] = [];
    for (const f of files) {
      for (const spec of specs(f)) {
        if (/@pingo\/server|apps\/server/.test(spec)) bad.push(`${f.replace(SRC + "/", "")}: ${spec}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
