import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

// PERF-017: the flag and country data were kept by the owner's decision (8 Dec 2026). They must stay in the source tree.
// The 19 public flag images that no question references were removed in a85535b and are restored with them.
const here = (p: string) => new URL(`./${p}`, import.meta.url);
const publicDir = (p: string) => new URL(`../public/${p}`, import.meta.url);

describe("flag and country assets are kept (PERF-017)", () => {
  it("the country data file is present", () => {
    expect(existsSync(here("assets/countries.json"))).toBe(true);
  });
  it("the flag images in src/assets are present", () => {
    expect(existsSync(here("assets/flags"))).toBe(true);
    expect(readdirSync(here("assets/flags")).length).toBeGreaterThan(0);
  });
  it("the public flag images removed in a85535b are present", () => {
    for (const f of ["bq.svg", "cc.svg", "gb-eng.svg", "tk.svg"]) expect(existsSync(publicDir(`flags/${f}`))).toBe(true);
  });
});
