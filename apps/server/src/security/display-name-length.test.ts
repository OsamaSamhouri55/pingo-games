// QA-017: a display name cut at MAX_NAME must not split an emoji (a surrogate pair is two UTF-16 units but one character).
import { describe, expect, it } from "vitest";
import { MAX_NAME } from "@pingo/shared";
import { truncateName } from "../accounts";

const endsInLoneHighSurrogate = (s: string) => /[\uD800-\uDBFF]$/.test(s);

describe("QA-017: display names are cut by character, not by UTF-16 unit", () => {
  it("a name longer than the limit with an emoji at the cut is not left with half an emoji", () => {
    const cut = truncateName("a".repeat(19) + "\u{1F600}" + "bcd");
    expect(endsInLoneHighSurrogate(cut)).toBe(false);
    expect([...cut].length).toBeLessThanOrEqual(MAX_NAME);
  });
  it("short names and plain names are unchanged", () => {
    expect(truncateName("Ali")).toBe("Ali");
    expect(truncateName("a".repeat(MAX_NAME + 5))).toBe("a".repeat(MAX_NAME));
  });
});
