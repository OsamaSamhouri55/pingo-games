#!/usr/bin/env node
// Builds a CANDIDATE word list from the pinned Arramooz database (ARCH-030). It never writes the live file:
// the output path is required. Usage: node build-dictionary.mjs <out.txt> [current-dictionary.txt]
// The Arramooz database is GPL-2.0 (see SOURCES.md). Its checksum is checked before it is read.
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { normalise } from "./normalise.mjs";

// node:sqlite is loaded with require, as the server's test harness does (vitest does not resolve the builtin).
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");

export const ARRAMOOZ = {
  repo: "linuxscout/arramooz",
  commit: "b055c5dea51b8a9152e7e66a7ca3b6f713fb187d",
  path: "data/arabicdictionary.sqlite",
  sha256: "ba315a497d919b684dab687c98b724e6495b68b98685a079a8c6944ef1e9ea49",
};

// The normalised, sorted, unique words of the nouns and verbs tables (both the unvocalised and the normalised forms).
export function buildWords(db) {
  const words = new Set();
  for (const table of ["nouns", "verbs"]) {
    for (const row of db.prepare(`SELECT unvocalized, normalized FROM ${table}`).all()) {
      for (const form of [row.unvocalized, row.normalized]) {
        const n = normalise(form);
        if (n) words.add(n);
      }
    }
  }
  return [...words].sort();
}

async function loadPinned() {
  const url = `https://raw.githubusercontent.com/${ARRAMOOZ.repo}/${ARRAMOOZ.commit}/${ARRAMOOZ.path}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch ${url}: ${res.status}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  const sum = createHash("sha256").update(bytes).digest("hex");
  if (sum !== ARRAMOOZ.sha256) throw new Error(`checksum mismatch: ${sum}`);
  const file = join(tmpdir(), `arramooz-${ARRAMOOZ.commit.slice(0, 12)}.sqlite`);
  writeFileSync(file, bytes);
  return file;
}

async function main() {
  const [out, current] = process.argv.slice(2);
  if (!out) throw new Error("usage: build-dictionary.mjs <out.txt> [current-dictionary.txt]");
  const db = new DatabaseSync(await loadPinned(), { readOnly: true });
  const words = buildWords(db);
  writeFileSync(out, words.join("\n") + "\n");
  console.log(`wrote ${words.length} words to ${out}`);
  if (current) {
    const have = new Set(readFileSync(current, "utf8").split("\n").filter(Boolean));
    const both = words.filter((w) => have.has(w)).length;
    console.log(`in current: ${both}; only in candidate: ${words.length - both}; only in current: ${have.size - both}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
