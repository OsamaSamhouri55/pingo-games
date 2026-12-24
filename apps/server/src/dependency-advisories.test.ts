import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Dependency advisories from the assurance run (Low findings SCAN-008 to SCAN-087 and SEC-009). Each row is one scanner
// advisory: the package and the version range the advisory covers. The test reads every version of the package in
// pnpm-lock.yaml and fails if any version falls inside the range. A package that is not installed passes. The ranges
// come from the advisory database, copied from the raw audit: they are not a list of versions we checked by hand.
const ADVISORIES = [
  { id: "SCAN-008", advisory: "1241276", pkg: "@fastify/busboy", vulnerable: "<3.2.2" },
  { id: "SCAN-009", advisory: "1240982", pkg: "@fastify/busboy", vulnerable: ">=1.0.0 <3.2.1" },
  { id: "SCAN-012", advisory: "1102341", pkg: "esbuild", vulnerable: "<=0.24.2" },
  { id: "SCAN-013", advisory: "1102341", pkg: "esbuild", vulnerable: "<=0.24.2" },
  { id: "SCAN-014", advisory: "1124066", pkg: "sharp", vulnerable: "<0.35.0" },
  { id: "SCAN-015", advisory: "1193725", pkg: "sharp", vulnerable: "<0.35.4" },
  { id: "SCAN-016", advisory: "1241331", pkg: "sharp", vulnerable: "<0.35.5" },
  { id: "SCAN-017", advisory: "1241260", pkg: "tinypool", vulnerable: "<=2.1.0" },
  { id: "SCAN-018", advisory: "1241261", pkg: "tinypool", vulnerable: "<2.1.2" },
  { id: "SCAN-019", advisory: "1243476", pkg: "undici", vulnerable: ">=4.0.0 <6.29.1" },
  { id: "SCAN-020", advisory: "1114594", pkg: "undici", vulnerable: "<6.24.0" },
  { id: "SCAN-021", advisory: "1137243", pkg: "undici", vulnerable: "<6.27.0" },
  { id: "SCAN-022", advisory: "1114642", pkg: "undici", vulnerable: "<6.24.0" },
  { id: "SCAN-023", advisory: "1130716", pkg: "undici", vulnerable: "<6.28.0" },
  { id: "SCAN-024", advisory: "1243482", pkg: "undici", vulnerable: ">=5.15.0 <6.29.1" },
  { id: "SCAN-025", advisory: "1121255", pkg: "undici", vulnerable: "<6.27.0" },
  { id: "SCAN-026", advisory: "1112496", pkg: "undici", vulnerable: "<6.23.0" },
  { id: "SCAN-027", advisory: "1130727", pkg: "undici", vulnerable: "<6.28.0" },
  { id: "SCAN-028", advisory: "1121242", pkg: "undici", vulnerable: "<6.27.0" },
  { id: "SCAN-029", advisory: "1243479", pkg: "undici", vulnerable: ">=4.2.1 <6.29.1" },
  { id: "SCAN-030", advisory: "1240039", pkg: "undici", vulnerable: "<6.28.1" },
  { id: "SCAN-031", advisory: "1130732", pkg: "undici", vulnerable: "<6.28.0" },
  { id: "SCAN-032", advisory: "1114640", pkg: "undici", vulnerable: "<6.24.0" },
  { id: "SCAN-033", advisory: "1114638", pkg: "undici", vulnerable: "<6.24.0" },
  { id: "SCAN-034", advisory: "1244534", pkg: "undici", vulnerable: "<6.27.0" },
  { id: "SCAN-038", advisory: "1242724", pkg: "vite", vulnerable: "<=6.4.3" },
  { id: "SCAN-043", advisory: "1139528", pkg: "vitest", vulnerable: "<3.2.6" },
  { id: "SCAN-045", advisory: "1119108", pkg: "ws", vulnerable: ">=8.0.0 <8.20.1" },
  { id: "SCAN-046", advisory: "1123259", pkg: "ws", vulnerable: ">=8.0.0 <8.21.0" },
  { id: "SCAN-047", advisory: "1243066", pkg: "zod", vulnerable: "<4.6.6" },
  { id: "SCAN-048", advisory: "1243066", pkg: "zod", vulnerable: "<4.6.6" },
  { id: "SCAN-049", advisory: "1102341", pkg: "esbuild", vulnerable: "<=0.24.2" },
  { id: "SCAN-050", advisory: "1112496", pkg: "undici", vulnerable: "<6.23.0" },
  { id: "SCAN-051", advisory: "1114594", pkg: "undici", vulnerable: "<6.24.0" },
  { id: "SCAN-052", advisory: "1114638", pkg: "undici", vulnerable: "<6.24.0" },
  { id: "SCAN-053", advisory: "1114640", pkg: "undici", vulnerable: "<6.24.0" },
  { id: "SCAN-054", advisory: "1114642", pkg: "undici", vulnerable: "<6.24.0" },
  { id: "SCAN-056", advisory: "1119108", pkg: "ws", vulnerable: ">=8.0.0 <8.20.1" },
  { id: "SCAN-058", advisory: "1121242", pkg: "undici", vulnerable: "<6.27.0" },
  { id: "SCAN-059", advisory: "1121255", pkg: "undici", vulnerable: "<6.27.0" },
  { id: "SCAN-060", advisory: "1123259", pkg: "ws", vulnerable: ">=8.0.0 <8.21.0" },
  { id: "SCAN-061", advisory: "1124066", pkg: "sharp", vulnerable: "<0.35.0" },
  { id: "SCAN-062", advisory: "1130716", pkg: "undici", vulnerable: "<6.28.0" },
  { id: "SCAN-063", advisory: "1130727", pkg: "undici", vulnerable: "<6.28.0" },
  { id: "SCAN-064", advisory: "1130732", pkg: "undici", vulnerable: "<6.28.0" },
  { id: "SCAN-065", advisory: "1137243", pkg: "undici", vulnerable: "<6.27.0" },
  { id: "SCAN-069", advisory: "1193725", pkg: "sharp", vulnerable: "<0.35.4" },
  { id: "SCAN-070", advisory: "1240039", pkg: "undici", vulnerable: "<6.28.1" },
  { id: "SCAN-071", advisory: "1240982", pkg: "@fastify/busboy", vulnerable: ">=1.0.0 <3.2.1" },
  { id: "SCAN-074", advisory: "1241276", pkg: "@fastify/busboy", vulnerable: "<3.2.2" },
  { id: "SCAN-075", advisory: "1241331", pkg: "sharp", vulnerable: "<0.35.5" },
  { id: "SCAN-079", advisory: "1242724", pkg: "vite", vulnerable: "<=6.4.3" },
  { id: "SCAN-082", advisory: "1243066", pkg: "zod", vulnerable: "<4.6.6" },
  { id: "SCAN-084", advisory: "1243476", pkg: "undici", vulnerable: ">=4.0.0 <6.29.1" },
  { id: "SCAN-085", advisory: "1243479", pkg: "undici", vulnerable: ">=4.2.1 <6.29.1" },
  { id: "SCAN-086", advisory: "1243482", pkg: "undici", vulnerable: ">=5.15.0 <6.29.1" },
  { id: "SCAN-087", advisory: "1244534", pkg: "undici", vulnerable: "<6.27.0" },
  { id: "SEC-009", advisory: "1243066", pkg: "zod", vulnerable: "<4.6.6" },
] as const;

const lock = readFileSync(new URL("../../../pnpm-lock.yaml", import.meta.url), "utf8");

// One comparator, such as "<6.24.0" or ">=5.15.0". A version is inside a range when every comparator holds.
const parse = (v: string) => v.split(".").map((n) => Number(n));
const cmp = (a: number[], b: number[]) => {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
};
function inside(version: string, range: string): boolean {
  return range.split(" ").every((c) => {
    const m = c.match(/^(<=|>=|<|>)(.+)$/);
    if (!m) throw new Error(`bad comparator ${c}`);
    const d = cmp(parse(version), parse(m[2]));
    return m[1] === "<" ? d < 0 : m[1] === "<=" ? d <= 0 : m[1] === ">" ? d > 0 : d >= 0;
  });
}

describe("installed dependencies are outside every advisory range (Low findings)", () => {
  for (const a of ADVISORIES) {
    it(`${a.id} (${a.advisory}): ${a.pkg} is not in ${a.vulnerable}`, () => {
      const escaped = a.pkg.replace(/[/@.]/g, (c) => `\\${c}`);
      const versions = [...lock.matchAll(new RegExp(`(?<![\\w/])${escaped}@(\\d+\\.\\d+\\.\\d+)`, "g"))].map((m) => m[1]);
      for (const v of versions) expect(inside(v, a.vulnerable), `${a.pkg}@${v}`).toBe(false);
    });
  }
});
