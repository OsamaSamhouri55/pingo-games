import { describe, expect, it } from "vitest";
import { countdown } from "./countdown";

describe("countdown (PERF-014)", () => {
  it("formats m:ss and never goes negative", () => {
    expect(countdown(10_000, 0).text).toBe("0:10");
    expect(countdown(125_000, 0).text).toBe("2:05");
    expect(countdown(1_000, 5_000).left).toBe(0);
    expect(countdown(1_000, 5_000).text).toBe("0:00");
  });
  it("says when the shown second next changes", () => {
    expect(countdown(10_000, 0).msToNextChange).toBe(1000); // exactly on a second: next change in one second
    expect(countdown(10_500, 0).msToNextChange).toBe(500);
    expect(countdown(10_000, 10_000).msToNextChange).toBe(0);
  });
});
