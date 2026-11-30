import { describe, expect, it } from "vitest";
import { getDictionary } from "./dictionary";

// PERF-007: the word set is built on first use, not when the module loads (it was about 100 ms on every new Room isolate).
describe("dictionary (PERF-007)", () => {
  it("is built once, on first use, and knows the starter words", () => {
    const a = getDictionary();
    expect(a.has("بيت")).toBe(true);
    expect(a.size).toBeGreaterThan(1000);
    expect(getDictionary()).toBe(a);
  });
});
