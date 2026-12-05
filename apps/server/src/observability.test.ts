/// <reference types="node" />
// OPS-011: Workers Logs are on, so a failure leaves a record the owner can read. Free plan: 200,000 events a day.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("observability (OPS-011)", () => {
  it("Workers Logs are enabled in wrangler.toml", () => {
    const toml = readFileSync(join(__dirname, "../wrangler.toml"), "utf8");
    expect(toml).toMatch(/\[observability\][^[]*enabled\s*=\s*true/);
  });
});
