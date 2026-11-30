import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// PERF-001: each game's screens load when that game is used. games.tsx must not import a game screen module
// as a value; it uses React.lazy instead.
const screenModules = [
  "./mafia-app", "./seen-jeem", "./fill-the-list", "./secret-hitler", "./board-quiz", "./charades", "./who-am-i",
  "./drawing", "./word-chain", "./five-right", "./scale", "./one-hint", "./auction", "./cipher", "./dakheel", "./letters",
];
describe("game screens are lazy (PERF-001)", () => {
  it("games.tsx has no static value import of a game screen module", () => {
    const src = readFileSync(join(__dirname, "games.tsx"), "utf8");
    const offenders = src.split("\n").filter((l) => /^import\s+(?!type\b)/.test(l) && screenModules.some((m) => l.includes(`from "${m}"`)));
    expect(offenders).toEqual([]);
  });
});
