import { describe, expect, it } from "vitest";
import worker from "./index";
import { createTestDb } from "./test-db";

// OPS-006: an invalid room code answers with the standard JSON error, not 200 with a different shape.
describe("error shape for room codes (OPS-006)", () => {
  it("an invalid room code on the join check is a 400 with { error: 'bad_room_code' }", async () => {
    const { DB } = createTestDb();
    // O, 0, I and 1 are not in the room-code alphabet, so this matches the route but is not a valid code.
    const res = await worker.fetch(new Request("https://pingoapp.me/api/rooms/O0I1"), { DB, ROOM: {}, LIMITER: {} } as never);
    expect(res.status).toBe(400);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(await res.json()).toEqual({ error: "bad_room_code" });
  });
});
