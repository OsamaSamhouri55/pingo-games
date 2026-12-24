import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Guards for the release and operations findings that live in config and docs rather than code. Each test reads the
// file the fix lives in and fails if the fix is removed. They run against the repository root, two levels above src.
const repo = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), "utf8");

describe("CI runs on every pull request (OPS-001)", () => {
  const ci = repo(".github/workflows/ci.yml");

  it("triggers on pull requests", () => {
    expect(ci).toMatch(/^on:\s*\n\s+pull_request:/m);
  });

  it("runs the root ci script, after a frozen install", () => {
    expect(ci).toContain("pnpm install --frozen-lockfile");
    expect(ci).toMatch(/run:\s*pnpm run ci/);
  });

  it("also runs on every push to main (owner decision, 25 Dec 2026)", () => {
    expect(ci).toMatch(/^on:\s*\n(?:.*\n)*?\s+push:\s*\n\s+branches:\s*\[\s*main\s*\]/m);
  });

  it("grants read-only token permissions", () => {
    expect(ci).toMatch(/permissions:\s*\n\s+contents:\s*read/);
  });
});

describe("rollback and staging are documented and configured (OPS-002)", () => {
  const runbook = repo("docs/runbook.md");
  const wrangler = repo("apps/server/wrangler.toml");

  it("the runbook has a rollback section with the Worker rollback command", () => {
    expect(runbook).toMatch(/^## Rolling back$/m);
    expect(runbook).toContain("npx wrangler rollback <version-id>");
  });

  it("the Worker config has a staging environment with its own D1 database", () => {
    expect(wrangler).toMatch(/^\[env\.staging\]$/m);
    expect(wrangler).toMatch(/database_name\s*=\s*"pingo-db-staging"/);
    expect(wrangler).toMatch(/database_name\s*=\s*"pingo-db"/);
  });
});

describe("backup and restore are documented (OPS-004)", () => {
  const runbook = repo("docs/runbook.md");

  it("has a backup and restore section", () => {
    expect(runbook).toMatch(/^## Backup and restore \(OPS-004\)$/m);
  });

  it("records a Time Travel bookmark before a migration and shows the restore command", () => {
    expect(runbook).toContain("wrangler d1 time-travel info pingo-db --remote");
    expect(runbook).toContain("wrangler d1 time-travel restore pingo-db --remote --bookmark");
  });

  it("covers the SQL export as a copy the owner keeps", () => {
    expect(runbook).toMatch(/\*\*Export \(a SQL file\)\.\*\*/);
  });
});

describe("the lockfile does not pin the vulnerable vite (SCAN-036)", () => {
  it("has no vite 5.4.21 entry", () => {
    expect(repo("pnpm-lock.yaml")).not.toMatch(/\bvite@5\.4\.21\b/);
  });
});

describe("no vite inside the vulnerable range (SCAN-078, GHSA-587h-7wmj-h5pm)", () => {
  // Vulnerable: vite <= 6.4.3. Patched from 6.4.4. The scanner reported this as "1242658", which is its internal advisory number.
  it("every vite version in the lockfile is 6.4.4 or later", () => {
    const versions = [...repo("pnpm-lock.yaml").matchAll(/\bvite@(\d+)\.(\d+)\.(\d+)/g)].map((m) => [Number(m[1]), Number(m[2]), Number(m[3])]);
    expect(versions.length).toBeGreaterThan(0);
    for (const [major, minor, patch] of versions) {
      expect(major > 6 || (major === 6 && (minor > 4 || (minor === 4 && patch >= 4)))).toBe(true);
    }
  });
});

// Dependency advisories (SCAN-010, 011, 035 to 044, 055 to 083). Each entry is a package and the lowest version that
// fixes every advisory the scanner reported for it. Versions in the lockfile must all meet it. A package with no entry
// in the lockfile passes, since it is not installed.
const PATCHED: Array<[string, string]> = [
  ["vite", "6.4.4"], // GHSA-4w7w-66w2-5vf9, -v6wh-96g9-6wx3, -698v-4r3x-3vcv, -fx2h-pf6j-xcff, -r825-w8mm-5pxw, -rq7h-c2jc-7f22, -587h-7wmj-h5pm, -9jrq-w75r-8gcw
  ["vitest", "4.1.11"], // GHSA-5xrq-8626-4rwp (>=3.2.6), GHSA-82fw-gwwq-j7x9 (>=4.1.11)
  ["@vitest/mocker", "4.1.12"], // GHSA-82fw-gwwq-j7x9 (>=4.1.11), GHSA-qxg6-89mg-rqv8 (>=4.1.12)
  ["tinypool", "2.1.2"], // advisories 1241260 (>=2.1.1) and 1241261 (>=2.1.2)
];
const atLeast = (version: string, min: string) => {
  const a = version.split(".").map(Number);
  const b = min.split(".").map(Number);
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return true;
};
describe("vulnerable dependencies stay on patched versions (SCAN-010 to SCAN-083)", () => {
  const lock = repo("pnpm-lock.yaml");
  for (const [name, min] of PATCHED) {
    it(`every ${name} in the lockfile is at least ${min}`, () => {
      const escaped = name.replace(/[/@.]/g, (c) => `\\${c}`);
      const versions = [...lock.matchAll(new RegExp(`(?<![\\w/])${escaped}@(\\d+\\.\\d+\\.\\d+)`, "g"))].map((m) => m[1]);
      for (const v of versions) expect(atLeast(v, min), `${name}@${v}`).toBe(true);
    });
  }
});

describe("pnpm supply-chain settings (SCAN-004, SCAN-005, SCAN-006)", () => {
  const ws = repo("pnpm-workspace.yaml");
  it("blocks transitive dependencies from tarballs and git", () => {
    expect(ws).toMatch(/^blockExoticSubdeps:\s*true\s*$/m);
  });
  it("delays brand-new versions by at least 7 days (minutes)", () => {
    const m = ws.match(/^minimumReleaseAge:\s*(\d+)\s*$/m);
    expect(m && Number(m[1]) >= 10080).toBe(true);
  });
  it("uses the no-downgrade trust policy", () => {
    expect(ws).toMatch(/^trustPolicy:\s*no-downgrade\s*$/m);
  });
});

describe("the production Worker is served on the zone only (OPS-017)", () => {
  const wrangler = repo("apps/server/wrangler.toml");
  it("disables the workers.dev hostname at the top level", () => {
    expect(wrangler).toMatch(/^workers_dev = false$/m);
  });
  it("sets PUBLIC_ORIGIN in the top-level vars, before the staging section", () => {
    const origin = wrangler.indexOf("PUBLIC_ORIGIN");
    expect(origin).toBeGreaterThan(-1);
    expect(origin).toBeLessThan(wrangler.indexOf("[env.staging]"));
  });
});

describe("no dead protocol or config (ARCH-014)", () => {
  it("has no echo message handler", () => {
    const sources = ["apps/server/src/room.ts", "apps/server/src/index.ts", "packages/shared/src/index.ts"];
    for (const f of sources) expect(repo(f), f).not.toMatch(/"echo"/);
  });
  it("reads ADMIN_PIN, which is declared", () => {
    expect(repo("apps/server/src/accounts.ts")).toContain("env.ADMIN_PIN");
  });
});
