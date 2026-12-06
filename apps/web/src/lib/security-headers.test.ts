/// <reference types="node" />
// SEC-010: the Pages site sends the security headers from public/_headers. This reads the file itself, so a
// change that drops a header or weakens the framing or script rules fails here.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const headers = readFileSync(resolve(here, "../../public/_headers"), "utf8");
const line = (name: string) => headers.split("\n").find((l) => l.trim().startsWith(`${name}:`)) ?? "";

describe("security headers (SEC-010)", () => {
  it("forbids framing the site (clickjacking)", () => {
    expect(line("X-Frame-Options")).toMatch(/DENY/);
    expect(line("Content-Security-Policy")).toMatch(/frame-ancestors 'none'/);
  });

  it("stops MIME sniffing", () => {
    expect(line("X-Content-Type-Options")).toMatch(/nosniff/);
  });

  it("the content policy blocks inline scripts and third-party scripts", () => {
    const csp = line("Content-Security-Policy");
    expect(csp).toMatch(/default-src 'self'/);
    expect(csp).toMatch(/script-src 'self'(;|$)/);
    expect(csp).toMatch(/object-src 'none'/);
  });

  it("sends a referrer policy", () => {
    expect(line("Referrer-Policy")).toMatch(/strict-origin-when-cross-origin/);
  });
});
