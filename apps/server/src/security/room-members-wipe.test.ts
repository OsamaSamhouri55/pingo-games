// PERF-018 (follow-up, 9 Dec 2026): a room that is wiped for being idle takes its room_members rows with it, so an account
// that deletes itself later does not call rooms that no longer exist.
import { beforeAll, describe, expect, it } from "vitest";
import { Room } from "../room";

describe("a wiped room removes its membership rows (PERF-018)", () => {
  beforeAll(() => {
    (globalThis as unknown as { WebSocketRequestResponsePair: unknown }).WebSocketRequestResponsePair = class {};
  });

  it("deletes room_members for this room code", async () => {
    const calls: { sql: string; args: unknown[] }[] = [];
    const DB = {
      prepare: (sql: string) => ({
        bind: (...args: unknown[]) => {
          calls.push({ sql, args });
          return { run: async () => ({}), all: async () => ({ results: [] }), first: async () => null };
        },
        run: async () => ({}),
      }),
    };
    const state = {
      storage: { get: async () => undefined, put: async () => {}, delete: async () => {}, deleteAll: async () => {}, setAlarm: async () => {}, deleteAlarm: async () => {} },
      waitUntil: () => {}, getWebSockets: () => [],
      acceptWebSocket: () => {},
      setWebSocketAutoResponse: () => {},
    };
    const room = new Room(state as never, { DB: DB as never });
    (room as unknown as { roomCode: string }).roomCode = "ABCD";
    await (room as unknown as { wipeRoom: () => Promise<void> }).wipeRoom();
    const delete_ = calls.find((c) => c.sql.startsWith("DELETE FROM room_members"));
    expect(delete_).toBeDefined();
    expect(delete_!.args).toEqual(["ABCD"]);
  });
});
