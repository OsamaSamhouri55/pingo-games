import { newClient, randomRoom } from "./session.mjs";
const base = process.argv[2] ?? "ws://localhost:8787";
const room = randomRoom();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const last = (m, t) => m.filter((x) => x.type === t).at(-1);
const ok = (cond, label) => { console.log(`${cond ? "PASS" : "FAIL"} ${label}`); if (!cond) process.exitCode = 1; };
const tvId = crypto.randomUUID();

const tv = await newClient(base, room); tv.send({ type: "watch", token: tvId, claimHost: true }); await wait(400);
const a = await newClient(base, room); a.send({ type: "join", name: "عمر" });
const b = await newClient(base, room); b.send({ type: "join", name: "Sara" }); await wait(700);
const lob = last(tv.msgs, "lobby");
ok(lob.hostId === tvId, "the TV is the host");
ok(lob.players.length === 2 && !lob.players.some((p) => p.playerId === tvId), "the TV is not a player; two phones are");
tv.send({ type: "host", command: "kick", playerId: b.id }); await wait(600);
ok(last(b.msgs, "kicked") !== undefined, "the TV can kick a phone");
ok(last(tv.msgs, "lobby").players.length === 1, "one player left after the kick");

for (const c of [tv, a, b]) try { c.ws.close(); } catch {}
await wait(200); process.exit();
