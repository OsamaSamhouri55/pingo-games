// ARCH-012: one way to normalise a username. Spaces and letter case do not make a second account, and sign-in finds the
// account the same way registration did.
import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { d1, openDb, type Db } from "./sqlite-d1";
import { handleAccount } from "../accounts";

const MIG = fileURLToPath(new URL("../../migrations", import.meta.url));
const ALL = ["0001_init.sql", "0002_accounts.sql", "0003_login_attempts.sql", "0004_saved_standings.sql", "0006_room_members.sql",
  "0007_saved_game_players.sql", "0008_seen_games.sql", "0009_drop_unused_tables.sql", "0010_username_nocase.sql"];

let db: Db;
let env: { DB: D1Database };
beforeEach(() => {
  db = openDb(ALL.slice(0, 8));
  db.exec(readFileSync(join(MIG, "0010_username_nocase.sql"), "utf8"));
  env = { DB: d1(db) };
});

const post = (path: string, body: object) =>
  handleAccount(new Request(`https://pingoapp.me${path}`, { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "198.51.100.77" }, body: JSON.stringify(body) }),
    env, new URL(`https://pingoapp.me${path}`));

describe("username normalisation (ARCH-012)", () => {
  it("signing in works with the spaces and letter case registration ignored", async () => {
    expect((await post("/api/auth/register", { username: " Osama01 ", password: "secret123" }))!.status).toBe(201);
    expect((await post("/api/auth/login", { username: " osama01 ", password: "secret123" }))!.status).toBe(200);
    expect((await post("/api/auth/login", { username: "OSAMA01", password: "secret123" }))!.status).toBe(200);
  });

  it("a second account cannot differ only by letter case or spaces", async () => {
    expect((await post("/api/auth/register", { username: "Osama01", password: "secret123" }))!.status).toBe(201);
    expect((await post("/api/auth/register", { username: "osama01", password: "secret123" }))!.status).toBe(409);
    expect((await post("/api/auth/register", { username: " Osama01", password: "secret123" }))!.status).toBe(409);
  });

  it("the sign-in counter is the same key for every spelling", async () => {
    await post("/api/auth/register", { username: "Osama01", password: "secret123" });
    for (const u of ["Osama01", "osama01", " OSAMA01 "]) await post("/api/auth/login", { username: u, password: "wrong-pass-1" });
    const rows = db.prepare("SELECT key FROM login_attempts").all() as { key: string }[];
    expect(rows.map((r) => r.key)).toContain("u:osama01");
    expect(rows.length).toBe(2); // the username key and the IP key, not one per spelling
  });
});
