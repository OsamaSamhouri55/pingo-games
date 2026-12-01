// ARCH-007: a prompt is remembered by its stable id, not its English text, so editing the text keeps its seen state.
import { describe, expect, it } from "vitest";
import { PROMPTS } from "./prompts";
import { promptKey, seenPromptKeys } from "./index";

describe("five right prompts (ARCH-007)", () => {
  it("every prompt has its own id", () => {
    expect(PROMPTS.every((p) => typeof p.id === "string" && p.id.length > 0)).toBe(true);
    expect(new Set(PROMPTS.map((p) => p.id)).size).toBe(PROMPTS.length);
  });
  it("editing the English text does not change the key", () => {
    expect(promptKey({ ...PROMPTS[0], en: "an edited prompt" })).toBe(promptKey(PROMPTS[0]));
  });
  it("a prompt seen under the old English-text key still counts as seen", () => {
    const legacy = new Set(["prompt:" + PROMPTS[0].en]);
    expect(seenPromptKeys(legacy).has(promptKey(PROMPTS[0]))).toBe(true);
    expect(seenPromptKeys(new Set()).size).toBe(0);
  });
  it("a prompt saved without an id (a game running at deploy) keys by its English text", () => {
    const old = { ar: "x", en: "Old prompt", answers: [] } as unknown as (typeof PROMPTS)[number];
    expect(promptKey(old)).toBe("prompt:Old prompt");
  });
});
