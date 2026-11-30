import { describe, expect, it } from "vitest";
import { QUESTIONS, questionById } from "./questions";

// PERF-008: the id map is built on first use, not at module load (about 20 ms and 3 MB per Room isolate).
describe("question id map (PERF-008)", () => {
  it("maps every question id, built once", () => {
    const m = questionById();
    expect(m.size).toBe(new Set(QUESTIONS.map((q) => q.id)).size);
    const first = QUESTIONS[0];
    expect(m.get(first.id)).toBe(first);
    expect(questionById()).toBe(m);
  });
});
