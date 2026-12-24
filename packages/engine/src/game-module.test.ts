import { describe, expect, it } from "vitest";
import * as contract from "./game-module";

// The file is type-only, so it has no runtime exports (same check as the ARCH-038 contracts files).
describe("game-module contract", () => {
  it("has no runtime exports", () => {
    expect(Object.keys(contract)).toEqual([]);
  });
});
