/// <reference types="node" />
import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import settings from "./host-settings.json";
import { GAMES } from "./games-catalog";
import { settingsFor } from "./host-settings-lookup";

const iconDir = join(__dirname, "../../public/host/icons-v2");

describe("host game settings", () => {
  it("has an entry for each of the 16 games, by engine id", () => {
    expect(settings.games.length).toBe(16);
    const ids = new Set(settings.games.map((g) => g.id));
    for (const g of GAMES) expect(ids.has(g.id), g.id).toBe(true);
  });
  it("leaves out PROPOSED options until the owner signs them off", () => {
    const text = JSON.stringify(settings);
    expect(text).not.toContain('"proposed"');
  });
  it("uses only icons that exist in the host icon folder", () => {
    for (const g of settings.games) for (const grp of g.groups) for (const o of (grp as { options?: { icon?: string }[] }).options ?? []) {
      if (o.icon) expect(existsSync(join(iconDir, `${o.icon}.svg`)), o.icon).toBe(true);
    }
  });
  // ARCH-028: the setup screens read these entries by slug. A renamed or missing slug fails here, not on app load.
  it("has the entry each setup screen reads", () => {
    for (const slug of ["mafia", "drawing", "who-am-i", "fill-list", "al-dakheel"]) {
      expect(() => settingsFor(slug), slug).not.toThrow();
    }
  });
});
