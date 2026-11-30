import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// PERF-002: the web imports the category list from ./categories. That module must not load any question pack,
// or the whole question bank ships to every phone.
describe("categories entry", () => {
  it("does not import question packs", () => {
    for (const f of ["categories.ts", "registry.ts"]) {
      const src = readFileSync(join(__dirname, f), "utf8");
      expect(src, f).not.toMatch(/from ["']\.\/pack-/);
      expect(src, f).not.toMatch(/from ["']\.\/questions["']/);
    }
  });
  it("lists the categories the web shows", async () => {
    const m = await import("./categories");
    expect(m.SJ_CATEGORIES.length).toBeGreaterThan(10);
    expect(m.SJ_CATEGORIES[0]).toHaveProperty("ar");
    expect(m.SJ_CATEGORIES[0]).toHaveProperty("kind");
  });
});
