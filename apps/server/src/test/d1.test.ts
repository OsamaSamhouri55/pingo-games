import { describe, expect, it } from "vitest";
import { migratedDb } from "./d1";

describe("test D1 helper", () => {
  it("applies the real migrations", async () => {
    const { DB, raw } = migratedDb();
    const tables = (raw.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[]).map((r) => r.name);
    expect(tables).toContain("users");
    expect(tables).toContain("sessions");
    const row = await DB.prepare("SELECT 1 AS ok").first<{ ok: number }>();
    expect(row?.ok).toBe(1);
  });
});
