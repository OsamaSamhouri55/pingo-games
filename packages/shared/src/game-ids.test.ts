import { describe, expect, it } from "vitest";
import { GAME_IDS, START_GAME_IDS } from "./index";

describe("game ids (ARCH-001)", () => {
  it("the 16 startable games are listed once each", () => {
    expect(START_GAME_IDS.length).toBe(16);
    expect(new Set(START_GAME_IDS).size).toBe(16);
  });
  it("the server's ids are the startable games plus mafiaApp", () => {
    expect(GAME_IDS.slice(0, 16)).toEqual([...START_GAME_IDS]);
    expect(GAME_IDS[16]).toBe("mafiaApp");
    expect(GAME_IDS.length).toBe(17);
  });
});
