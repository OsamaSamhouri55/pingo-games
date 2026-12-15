// SEC-011: a room socket opens only from this site. A request with no Origin (not a browser) is not blocked by this check.
import { describe, expect, it } from "vitest";
import worker from "../index";

const wsFrom = (origin: string | null) =>
  new Request("https://pingoapp.me/ws/ABCD?v=1", { headers: origin ? { origin } : {} });

describe("room socket origin (SEC-011)", () => {
  it("refuses a socket opened from another site", async () => {
    const res = await worker.fetch(wsFrom("https://evil.example"), { DB: {} } as never);
    expect(res.status).toBe(403);
  });

  it("accepts a socket from the configured site (ARCH-040: the origin comes from PUBLIC_ORIGIN, not a literal)", async () => {
    const res = await worker.fetch(wsFrom("https://pingoapp.me"), { DB: {}, PUBLIC_ORIGIN: "https://pingoapp.me" } as never).catch(() => null);
    expect(res?.status).not.toBe(403);
  });

  it("the local development site is accepted when it is the configured origin", async () => {
    const res = await worker.fetch(wsFrom("http://localhost:5173"), { DB: {}, PUBLIC_ORIGIN: "http://localhost:5173" } as never).catch(() => null);
    expect(res?.status).not.toBe(403);
  });
});
