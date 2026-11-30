import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// PERF-006: the web client imports the light entry; it must not pull in zod (about 59 KB minified).
describe("light entry", () => {
  it("does not import zod, directly or through its modules", () => {
    const files = ["light.ts", "room-code.ts", "messages.ts", "standings.ts"];
    for (const f of files) {
      const src = readFileSync(join(__dirname, f), "utf8");
      expect(src, f).not.toMatch(/from ["']zod["']/);
    }
  });
  it("exports what the web uses", async () => {
    const m = await import("./light");
    expect(typeof m.isRoomCode).toBe("function");
    expect(typeof m.generateRoomCode).toBe("function");
    expect(typeof m.placeOf).toBe("function");
    expect(typeof m.standings).toBe("function");
    expect(m.isRoomCode("ABCD")).toBe(true);
    expect(m.isRoomCode("AB0D")).toBe(false);
  });
});
