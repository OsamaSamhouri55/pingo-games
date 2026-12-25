import { describe, expect, it } from "vitest";
import { joinViaFrom, markJoinOpened, sinceJoinOpened } from "./join-timing";

// An in-memory Storage with the two methods the helpers use.
function store() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => (m.has(k) ? m.get(k)! : null), setItem: (k: string, v: string) => void m.set(k, v) };
}

describe("how the phone reached the join page (usage events)", () => {
  it("reads the via marker, and defaults to a plain link", () => {
    expect(joinViaFrom("?via=qr")).toBe("qr");
    expect(joinViaFrom("?via=code")).toBe("code");
    expect(joinViaFrom("")).toBe("link");
    expect(joinViaFrom("?via=anything-else")).toBe("link");
  });
});

describe("time since the join page first opened (usage events)", () => {
  it("keeps the first open time, so a reload does not reset it", () => {
    const s = store();
    markJoinOpened(s, "ABCD", 1_000);
    markJoinOpened(s, "ABCD", 5_000);
    expect(sinceJoinOpened(s, "ABCD", 6_200)).toBe(5_200);
  });

  it("is undefined when the page was never marked", () => {
    expect(sinceJoinOpened(store(), "ABCD", 9_000)).toBeUndefined();
  });

  it("is kept per room code", () => {
    const s = store();
    markJoinOpened(s, "ABCD", 1_000);
    expect(sinceJoinOpened(s, "WXYZ", 2_000)).toBeUndefined();
  });

  it("is undefined for a clock that went backwards, and capped at 24 hours", () => {
    const s = store();
    markJoinOpened(s, "ABCD", 10_000);
    expect(sinceJoinOpened(s, "ABCD", 9_000)).toBeUndefined();
    markJoinOpened(store(), "EFGH", 0);
    const t = store(); markJoinOpened(t, "ABCD", 0);
    expect(sinceJoinOpened(t, "ABCD", 999_999_999_999)).toBe(86_400_000);
  });
});
