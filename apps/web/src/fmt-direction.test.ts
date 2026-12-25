// A name written in the other direction from its sentence is isolated (U+2068 … U+2069, the plain-text form of
// <bdi>), so its own punctuation stays with it. Without this, "Jo :)" in an Arabic sentence shows as "): Jo".
import { describe, expect, it } from "vitest";
import { fmt } from "./ui";

const FSI = "\u2068";
const PDI = "\u2069";

describe("names in sentences of the other direction", () => {
  it("isolates a Latin name in an Arabic sentence", () => {
    expect(fmt("إنت جوّا يا {name}!", { name: "Jo :)" })).toBe(`إنت جوّا يا ${FSI}Jo :)${PDI}!`);
  });
  it("isolates an Arabic name in an English sentence", () => {
    expect(fmt("You're in, {name}!", { name: "سارة :)" })).toBe(`You're in, ${FSI}سارة :)${PDI}!`);
  });
  it("leaves a name in the same direction as its sentence unchanged", () => {
    expect(fmt("You're in, {name}!", { name: "Jo :)" })).toBe("You're in, Jo :)!");
    expect(fmt("إنت جوّا يا {name}!", { name: "سارة" })).toBe("إنت جوّا يا سارة!");
  });
  it("leaves numbers and names without letters unchanged", () => {
    expect(fmt("الفريق {n}", { n: 2 })).toBe("الفريق ٢");
    expect(fmt("You're in, {name}!", { name: "😀😀" })).toBe("You're in, 😀😀!");
  });
});
