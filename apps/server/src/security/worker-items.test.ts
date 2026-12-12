// Retests for four assurance items on the Worker and shared schema: OPS-009 (daily cleanup), OPS-012 (health),
// OPS-014 (JSON 404 for unknown API paths), OPS-015 (one display-name limit), PERF-006 (light entry has no zod).
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import worker from "../index";
import { ClientMessage, MAX_NAME } from "@pingo/shared";
import { d1, openDb } from "./sqlite-d1";

const MIGRATIONS = readdirSync(new URL("../../migrations", import.meta.url)).filter((f) => f.endsWith(".sql")).sort();
const fresh = () => d1(openDb(MIGRATIONS));
// A D1 whose every statement fails, like a D1 outage.
const brokenDb = () => ({ prepare() { throw new Error("D1 unavailable"); } }) as never;

describe("OPS-009: the daily cleanup removes expired sessions", () => {
  it("scheduled() deletes expired sessions and keeps live ones", async () => {
    const db = openDb(MIGRATIONS);
    db.prepare("INSERT INTO users (id, username, display_name) VALUES ('u1', 'alice', 'Alice')").run();
    const now = Math.floor(Date.now() / 1000);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ('old', 'u1', ?)").run(now - 60);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ('live', 'u1', ?)").run(now + 3600);
    await worker.scheduled({} as never, { DB: d1(db) } as never);
    const left = db.prepare("SELECT token_hash FROM sessions ORDER BY token_hash").all() as { token_hash: string }[];
    expect(left.map((r) => r.token_hash)).toEqual(["live"]);
  });
});

describe("OPS-012: health reports D1 failure as a 503 JSON answer", () => {
  it("200 with a release field when D1 answers", async () => {
    const res = await worker.fetch(new Request("https://pingo.test/api/health"), { DB: fresh(), ROOM: { idFromName: (n: string) => n, get: () => ({ fetch: async () => Response.json({ ok: true }) }) }, RELEASE: "test-1" } as never);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; release: string };
    expect(body.ok).toBe(true);
    expect(body.release).toBe("test-1");
  });

  it("503 JSON with ok:false when D1 fails, not a bare 500", async () => {
    const res = await worker.fetch(new Request("https://pingo.test/api/health"), { DB: brokenDb() } as never);
    expect(res.status).toBe(503);
    expect(res.headers.get("content-type")).toMatch(/json/);
    expect(((await res.json()) as { ok: boolean }).ok).toBe(false);
  });
});

describe("OPS-014: unknown API paths answer with JSON, not plain text", () => {
  it("GET /api/does-not-exist returns a JSON 404", async () => {
    const res = await worker.fetch(new Request("https://pingo.test/api/does-not-exist"), { DB: fresh() } as never);
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toMatch(/json/);
    expect(await res.json()).toEqual({ error: "not_found" });
  });
});

describe("OPS-015: one display-name limit", () => {
  it("the shared limit is 20 and the join message accepts a 20-character name", () => {
    expect(MAX_NAME).toBe(20);
    expect(ClientMessage.safeParse({ type: "join", name: "a".repeat(MAX_NAME) }).success).toBe(true);
  });

  it("a 21-character name is refused by the join message", () => {
    expect(ClientMessage.safeParse({ type: "join", name: "a".repeat(MAX_NAME + 1) }).success).toBe(false);
  });
});

describe("PERF-006: the light entry used by the web app does not load zod", () => {
  it("packages/shared/src/light.ts has no zod import", () => {
    const src = readFileSync(new URL("../../../../packages/shared/src/light.ts", import.meta.url), "utf8");
    expect(src).not.toMatch(/from\s+["']zod["']/);
  });
});
