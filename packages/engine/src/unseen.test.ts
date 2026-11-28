import { describe, expect, it } from "vitest";
import { createRng } from "./rng";
import { unseenFirst } from "./unseen";

describe("unseenFirst", () => {
  const items = ["a", "b", "c", "d", "e"];
  const key = (s: string) => "k:" + s;

  it("puts unseen items before seen ones", () => {
    const out = unseenFirst(items, key, new Set(["k:a", "k:b"]), createRng(1));
    expect(out.slice(0, 3).sort()).toEqual(["c", "d", "e"]);
    expect(out.slice(3).sort()).toEqual(["a", "b"]);
  });

  it("starts a new random cycle when everything has been seen", () => {
    const out = unseenFirst(items, key, new Set(items.map(key)), createRng(2));
    expect(out.slice().sort()).toEqual(items);
  });

  it("is deterministic for a seed", () => {
    const a = unseenFirst(items, key, new Set(), createRng(7));
    const b = unseenFirst(items, key, new Set(), createRng(7));
    expect(a).toEqual(b);
  });
});
