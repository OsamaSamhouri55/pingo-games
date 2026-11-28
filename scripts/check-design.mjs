// Design checks (fail the build):
//  1. src/styles/tokens.css is up to date with design-tokens.json (regenerates and compares).
//  2. No raw hex colours in app code outside tokens.css and the artwork in src/assets (flags, badges).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "apps/web/src");
const failures = [];

const before = readFileSync(join(src, "styles/tokens.css"), "utf8");
execFileSync(process.execPath, [join(root, "scripts/gen-tokens.mjs")], { stdio: "ignore" });
const after = readFileSync(join(src, "styles/tokens.css"), "utf8");
if (before !== after) failures.push("tokens.css was out of date (it has been regenerated; commit it)");

const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  if (statSync(p).isDirectory()) return f === "assets" ? [] : walk(p);
  return /\.(css|tsx?)$/.test(f) && !p.endsWith("styles/tokens.css") ? [p] : [];
});
const HEX = /#[0-9a-fA-F]{3,6}\b/g;
for (const file of walk(src)) {
  readFileSync(file, "utf8").split("\n").forEach((line, i) => {
    if (HEX.test(line)) failures.push(`${relative(root, file)}:${i + 1} raw colour: ${line.trim().slice(0, 100)}`);
    HEX.lastIndex = 0;
  });
}

if (failures.length) {
  console.error("Design check failed:\n" + failures.join("\n"));
  process.exit(1);
}
console.log("Design check passed.");
