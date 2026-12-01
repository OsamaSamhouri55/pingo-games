// The generated list matches the bank (ARCH-023): if the bank changes, regenerate src/playable.ts.
import { expect, it } from "vitest";
import { PLAYABLE_CATEGORIES } from "./index";
import { PLAYABLE_CATEGORY_IDS } from "./playable";

it("the client's category list matches the question bank", () => {
  expect([...PLAYABLE_CATEGORY_IDS]).toEqual([...PLAYABLE_CATEGORIES]);
});
