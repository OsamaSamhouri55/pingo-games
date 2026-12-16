import { describe, expect, it } from "vitest";
import * as contracts from "./contracts";

// ARCH-038: the wire contract is type-only, so importing it never loads game code.
describe("fill-the-list contracts (ARCH-038)", () => {
  it("exports no runtime values", () => {
    expect(Object.keys(contracts)).toEqual([]);
  });
});
