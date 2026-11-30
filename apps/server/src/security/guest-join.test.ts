// BIZ-001: guests (no account) can join a room by code (PLAN section 2, "Players who don't log in still play").
// The Worker must pass the room a request with no user id, even if the client sent its own x-user-id header.
import { describe, expect, it } from "vitest";
import worker from "../index";

function run(headers: Record<string, string>) {
  const seen: Headers[] = [];
  const env = {
    DB: { prepare: () => ({ bind: () => ({ first: async () => null }), first: async () => null }) } as never,
    ROOM: {
      idFromName: () => "id",
      get: () => ({ fetch: async (req: Request) => { seen.push(req.headers); return { status: 101 } as unknown as Response; } }),
    } as never,
  };
  const req = new Request("https://pingoapp.me/ws/ABCD", { headers: { upgrade: "websocket", ...headers } });
  return { status: () => worker.fetch(req, env as never).then((r) => r.status), seen };
}

describe("guest join (BIZ-001)", () => {
  it("a guest without a session reaches the room", async () => {
    const r = run({});
    expect(await r.status()).toBe(101);
    expect(r.seen[0].get("x-user-id")).toBeNull();
  });

  it("a guest cannot pass their own x-user-id to the room", async () => {
    const r = run({ "x-user-id": "11111111-2222-4333-8444-555555555555" });
    expect(await r.status()).toBe(101);
    expect(r.seen[0].get("x-user-id")).toBeNull();
  });
});
