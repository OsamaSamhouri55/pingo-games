import { describe, expect, it } from "vitest";
import { jsonError } from "./http";

// OPS-006: every error is { "error": "<code>" } with the HTTP status and a JSON content type.
describe("jsonError (OPS-006)", () => {
  it("returns the status, a JSON content type and the code", async () => {
    const res = jsonError(400, "bad_room_code");
    expect(res.status).toBe(400);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(await res.json()).toEqual({ error: "bad_room_code" });
  });

  it("keeps the same shape for 404 and 426", async () => {
    expect(await jsonError(404, "not_found").json()).toEqual({ error: "not_found" });
    const upgrade = jsonError(426, "expected_websocket");
    expect(upgrade.status).toBe(426);
    expect(await upgrade.json()).toEqual({ error: "expected_websocket" });
  });
});
