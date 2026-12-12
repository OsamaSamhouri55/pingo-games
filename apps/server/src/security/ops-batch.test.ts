/// <reference types="node" />
// OPS-009 (the daily session cleanup), OPS-012 (a D1 failure answers 503) and OPS-014 (an unknown API path answers JSON).
import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import worker from "../index";
import { d1, openDb } from "./sqlite-d1";

const files = readdirSync(fileURLToPath(new URL("../../migrations", import.meta.url))).filter((f) => f.endsWith(".sql")).sort();

describe("operations batch", () => {
  it("the daily cleanup deletes expired sessions and keeps live ones (OPS-009)", async () => {
    const db = openDb(files);
    const now = Math.floor(Date.now() / 1000);
    db.exec("INSERT INTO users (id, display_name) VALUES ('u1', 'Ali')");
    db.exec(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ('expired', 'u1', ${now - 10}), ('live', 'u1', ${now + 3600})`);
    await worker.scheduled({} as ScheduledController, { DB: d1(db) } as never);
    const left = (db.prepare("SELECT token_hash FROM sessions").all() as { token_hash: string }[]).map((r) => r.token_hash);
    expect(left).toEqual(["live"]);
  });

  it("the health check answers 503 when D1 fails (OPS-012)", async () => {
    const env = { DB: { prepare() { throw new Error("D1 unavailable"); } } };
    const res = await worker.fetch(new Request("https://pingoapp.me/api/health"), env as never);
    expect(res.status).toBe(503);
    expect(((await res.json()) as { ok: boolean }).ok).toBe(false);
  });

  it("the health check answers 200 when D1 works", async () => {
    const res = await worker.fetch(new Request("https://pingoapp.me/api/health"), { DB: d1(openDb(files)), ROOM: { idFromName: (n: string) => n, get: () => ({ fetch: async () => Response.json({ ok: true }) }) } } as never);
    expect(res.status).toBe(200);
    expect(((await res.json()) as { ok: boolean }).ok).toBe(true);
  });

  it("an unknown API path answers JSON 404 (OPS-014)", async () => {
    const res = await worker.fetch(new Request("https://pingoapp.me/api/nope"), { DB: d1(openDb(files)) } as never);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not_found" });
  });
});
