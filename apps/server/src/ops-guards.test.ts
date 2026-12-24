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
