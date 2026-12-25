import { describe, expect, it } from "vitest";
import { createTestDb } from "../test-db";
import { deleteAccount, type AccountEnv } from "../accounts";
import { accountUsageHash, guestUsageHash } from "../usage-events";

// Deleting an account removes every usage event made under that account, and no others.
const SALT = "test-salt-usage";

type Sql = ReturnType<typeof createTestDb>["sql"];

async function insertEvent(sql: Sql, hash: string | null) {
  sql.prepare("INSERT INTO usage_events (event, player_hash) VALUES (?, ?)").run("join_started", hash);
}

function countRows(sql: Sql): number {
  return (sql.prepare("SELECT COUNT(*) AS n FROM usage_events").get() as { n: number }).n;
}

describe("deleting an account removes its usage events", () => {
  it("removes the account's events and keeps guest and other-account events", async () => {
    const { DB, sql } = createTestDb();
    const mine = (await accountUsageHash(SALT, "user-me"))!;
    const other = (await accountUsageHash(SALT, "user-other"))!;
    const guest = (await guestUsageHash(SALT, "seat-guest"))!;
    await insertEvent(sql, mine);
    await insertEvent(sql, mine);
    await insertEvent(sql, other);
    await insertEvent(sql, guest);
    await insertEvent(sql, null);

    const env = { DB, LIMITER: {} as DurableObjectNamespace, USAGE_SALT: SALT } as AccountEnv;
    await deleteAccount(env, "user-me", null);

    expect(countRows(sql)).toBe(3);
    const left = sql.prepare("SELECT player_hash AS h FROM usage_events ORDER BY id").all() as { h: string | null }[];
    expect(left.map((r) => r.h)).toEqual([other, guest, null]);
  });

  it("removes nothing when no salt is set, because no hash was stored", async () => {
    const { DB, sql } = createTestDb();
    await insertEvent(sql, await guestUsageHash(SALT, "seat-guest"));
    await insertEvent(sql, null);

    const env = { DB, LIMITER: {} as DurableObjectNamespace } as AccountEnv;
    await deleteAccount(env, "user-me", null);

    expect(countRows(sql)).toBe(2);
  });
});

describe("usage hashes", () => {
  it("keeps an account's hash separate from a guest seat with the same text", async () => {
    expect(await accountUsageHash(SALT, "abc")).not.toBe(await guestUsageHash(SALT, "abc"));
  });

  it("gives no hash without a salt", async () => {
    expect(await accountUsageHash(undefined, "user-me")).toBeNull();
    expect(await guestUsageHash("", "seat-guest")).toBeNull();
  });
});
