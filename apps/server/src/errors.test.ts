import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { jsonError } from "./errors";

// OPS-014: every API error has one shape, {"error": "<code>"}, JSON content type. The web client keys off the code.
describe("jsonError (OPS-014)", () => {
  it("returns the status, JSON content type and {error: code} body", async () => {
    const res = jsonError("not_found", 404);
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toBe("application/json");
    expect(await res.json()).toEqual({ error: "not_found" });
  });

  it("passes extra headers through", () => {
    const res = jsonError("too_many_attempts", 429, { "retry-after": "60" });
    expect(res.headers.get("retry-after")).toBe("60");
  });
});

describe("error responses use the shared helper (OPS-014)", () => {
  const index = readFileSync(new URL("./index.ts", import.meta.url), "utf8");
  const accounts = readFileSync(new URL("./accounts.ts", import.meta.url), "utf8");

  it("index.ts builds no inline error bodies", () => {
    expect(index).not.toMatch(/Response\.json\(\{\s*error:/);
  });

  it("accounts.ts builds no inline error bodies", () => {
    expect(accounts).not.toMatch(/json\(\{\s*error:/);
  });
});
