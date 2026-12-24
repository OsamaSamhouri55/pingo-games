import { describe, expect, it } from "vitest";
import { STRINGS } from "./lib/i18n";

// BIZ-017: a kick only removes the player, so the kicked player's message must say they can rejoin with the code.
describe("the kicked message says a kick is not a ban (BIZ-017)", () => {
  it("Arabic tells the player they can rejoin with the code", () => {
    expect(STRINGS.ar.kicked).toMatch(/طردك/);
    expect(STRINGS.ar.kicked).toMatch(/تقدر تدخل بالكود مرة ثانية|يمكنك الدخول مرة أخرى بالكود/);
  });

  it("English tells the player they can rejoin with the code", () => {
    expect(STRINGS.en.kicked).toMatch(/removed from the room/);
    expect(STRINGS.en.kicked).toMatch(/rejoin with the code/);
  });
});
