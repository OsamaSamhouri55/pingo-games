import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { playerHash, recordEvent } from "./usage-events";

// A fake D1 that records each statement and its bindings.
function fakeDb(fail = false) {
  const calls: { sql: string; args: unknown[] }[] = [];
  const db = {
    prepare(sql: string) {
      return {
        bind(...args: unknown[]) {
          return {
            run: async () => {
              calls.push({ sql, args });
              if (fail) throw new Error("D1 is down");
              return {};
            },
          };
        },
      };
    },
  } as unknown as D1Database;
  return { db, calls };
}

describe("playerHash (usage events)", () => {
  it("stores no hash without the salt", async () => {
    expect(await playerHash(undefined, "seat-abc")).toBeNull();
    expect(await playerHash("", "seat-abc")).toBeNull();
  });

  it("is a 64-character hex string that does not contain the seat id", async () => {
    const h = await playerHash("salt-1", "seat-abc");
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).not.toContain("seat-abc");
  });

  it("is stable for one salt and changes with another salt", async () => {
    expect(await playerHash("salt-1", "seat-abc")).toBe(await playerHash("salt-1", "seat-abc"));
    expect(await playerHash("salt-1", "seat-abc")).not.toBe(await playerHash("salt-2", "seat-abc"));
  });
});

describe("recordEvent (usage events)", () => {
  it("writes the event with only the counted fields, in column order", async () => {
    const { db, calls } = fakeDb();
    await recordEvent(db, { event: "join_failed", roomCode: "ABCD", roomSize: 3, playerHash: "h", detail: "name_invalid" });
    expect(calls).toHaveLength(1);
    expect(calls[0].sql).toMatch(/INSERT INTO usage_events \(event, room_code, room_size, player_hash, detail, method, since_open_ms\)/);
    expect(calls[0].args).toEqual(["join_failed", "ABCD", 3, "h", "name_invalid", null, null]);
  });

  it("fills missing fields with null", async () => {
    const { db, calls } = fakeDb();
    await recordEvent(db, { event: "room_created" });
    expect(calls[0].args).toEqual(["room_created", null, null, null, null, null, null]);
  });

  it("stores the join method and the time since the page first opened", async () => {
    const { db, calls } = fakeDb();
    await recordEvent(db, { event: "join_seated", roomCode: "ABCD", roomSize: 2, playerHash: "h", method: "qr", sinceOpenMs: 4200 });
    expect(calls[0].args).toEqual(["join_seated", "ABCD", 2, "h", null, "qr", 4200]);
  });

  it("drops a failed write without throwing, so the game goes on", async () => {
    const { db } = fakeDb(true);
    await expect(recordEvent(db, { event: "game_started", roomCode: "ABCD" })).resolves.toBeUndefined();
  });
});

// The events are wired into the room and the game runner, and the table is in the migration.
describe("usage events are wired (usage-events)", () => {
  const read = (p: string) => readFileSync(join(__dirname, p), "utf8");
  it("every event is recorded where the room or game runner does its work", () => {
    const code = read("room.ts") + read("game-runner.ts");
    for (const ev of ["room_created", "join_started", "join_failed", "join_seated", "seat_reclaimed", "game_selected", "game_started", "game_finished"]) {
      expect(code, ev).toContain(`"${ev}"`);
    }
  });
  it("the room never stores a raw seat id in a usage event", () => {
    // Each event object is the text from "{ event:" (on the same line or the next) to its closing "}".
    const objects = read("room.ts").match(/\{\s*event: [^}]*\}/g) ?? [];
    expect(objects.length).toBeGreaterThanOrEqual(6);
    for (const o of objects) expect(o).not.toMatch(/\bplayerId\b/);
  });
  it("the migration creates the usage_events table", () => {
    expect(readFileSync(join(__dirname, "..", "migrations", "0017_usage_events.sql"), "utf8")).toMatch(/CREATE TABLE usage_events/);
  });
});
