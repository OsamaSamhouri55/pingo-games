// ARCH-030: the build step takes the normalised nouns and verbs, dropping duplicates and bad characters, sorted.
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { buildWords } from "./build-dictionary.mjs";

const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");

describe("buildWords", () => {
  it("normalises, de-duplicates and sorts the nouns and verbs", () => {
    const db = new DatabaseSync(":memory:");
    db.exec("CREATE TABLE nouns (unvocalized TEXT, normalized TEXT); CREATE TABLE verbs (unvocalized TEXT, normalized TEXT)");
    db.exec("INSERT INTO nouns VALUES ('مَدْرَسَة', 'مدرسة'); INSERT INTO nouns VALUES ('أكل', NULL); INSERT INTO nouns VALUES ('abc2', 'abc2')");
    db.exec("INSERT INTO verbs VALUES ('أكل', 'ءكل')");
    expect(buildWords(db)).toEqual(["اكل", "مدرسه", "ءكل"].sort());
  });
});
