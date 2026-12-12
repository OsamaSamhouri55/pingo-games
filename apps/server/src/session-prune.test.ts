// PERF-022: the daily cleanup removes expired sessions in bounded batches, so one run is never one long write.
import { describe, expect, it } from "vitest";
import { pruneExpiredSessions } from "./accounts";
import { createTestDb } from "./test-db";

function seedSessions(expired: number) {
  const { DB, sql } = createTestDb();
  const now = Math.floor(Date.now() / 1000);
  sql.exec(`INSERT INTO users (id, username, display_name) VALUES ('user-a', 'alice_1', 'Alice')`);
  const insert = sql.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, 'user-a', ?)");
  for (let i = 0; i < expired; i++) insert.run(`old-${i}`, now - 60);
  insert.run("fresh", now + 3600);
  return { DB, sql, now, left: () => (sql.prepare("SELECT COUNT(*) AS n FROM sessions WHERE expires_at < ?").get(now) as { n: number }).n };
}

describe("expired sessions are pruned in bounded batches (PERF-022)", () => {
  it("removes every expired session across batches, and keeps live ones", async () => {
    const { DB, sql, now, left } = seedSessions(2500);
    await pruneExpiredSessions({ DB }, now, 1000, 10);
    expect(left()).toBe(0);
    expect((sql.prepare("SELECT COUNT(*) AS n FROM sessions WHERE token_hash = 'fresh'").get() as { n: number }).n).toBe(1);
  });
  it("stops after the batch limit, so one run deletes at most batch x maxBatches rows", async () => {
    const { DB, sql, now } = seedSessions(2500);
    await pruneExpiredSessions({ DB }, now, 1000, 1);
    expect((sql.prepare("SELECT COUNT(*) AS n FROM sessions").get() as { n: number }).n).toBe(1501);
  });
});
