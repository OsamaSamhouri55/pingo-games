import { describe, expect, it, vi } from "vitest";
import worker from "./index";

// OPS-003: an unexpected failure becomes a 500 with the standard error shape, and a structured log line
// that has no query string, usernames or tokens.
describe("Worker error handling (OPS-003)", () => {
  it("returns 500 server_error and logs one JSON line when the database throws", async () => {
    const logged: string[] = [];
    const spy = vi.spyOn(console, "error").mockImplementation((line: string) => {
      logged.push(String(line));
    });
    const brokenDb = {
      prepare() {
        throw new Error("D1 is down");
      },
    };
    // A signed-in check reads the database. /api/health is not used here: it answers 503 by design (OPS-012).
    const request = new Request("https://pingoapp.me/api/rooms/ABCD?username=secret-name&token=abc", {
      headers: { cookie: "pingo_session=secret-token" },
    });
    const env = { DB: brokenDb, ROOM: {} } as unknown as Parameters<typeof worker.fetch>[1];

    const res = await worker.fetch(request, env);
    spy.mockRestore();

    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "server_error" });
    expect(logged).toHaveLength(1);
    const entry = JSON.parse(logged[0]) as Record<string, unknown>;
    expect(entry).toMatchObject({ level: "error", event: "unhandled_error", method: "GET", path: "/api/rooms/[code]" });
    // OPS-030: the room code is a join credential, so the log keeps only the path shape.
    expect(logged[0]).not.toContain("ABCD");
    expect(typeof entry.requestId).toBe("string");
    // no query string, no secrets in the log line
    expect(logged[0]).not.toContain("secret-name");
    expect(logged[0]).not.toContain("token=");
    expect(logged[0]).not.toContain("secret-token");
  });

  it("unknown paths still return the JSON 404", async () => {
    const res = await worker.fetch(new Request("https://pingoapp.me/api/nope"), { DB: {}, ROOM: {} } as never);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not_found" });
  });
});
