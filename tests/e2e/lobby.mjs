import { newClient } from "./session.mjs";
const base = process.argv[2] ?? "ws://localhost:8787";
const room = "T" + Math.random().toString(36).slice(2, 5).toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, "X").padEnd(3, "X");
const code = room.slice(0, 4).padEnd(4, "X");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const last = (m, t) => m.filter((x) => x.type === t).at(-1);
const ok = (cond, label) => { console.log(`${cond ? "PASS" : "FAIL"} ${label}`); if (!cond) process.exitCode = 1; };

const host = await newClient(base, code); host.send({ type: "join", name: "Osama" });
const guest = await newClient(base, code); guest.send({ type: "join", name: "Sara" });
await wait(800);
ok(last(host.msgs, "lobby").players.length === 2 && last(host.msgs, "lobby").hostId === host.id, "host and guest are in the lobby, the first one is host");

// Guest drops (phone locked / network off) then rejoins with the same account
guest.ws.close(); await wait(800);
ok(last(host.msgs, "lobby").players.find((p) => p.playerId === guest.id)?.connected === false, "a dropped phone shows as offline");
const guest2 = await newClient(base, code, guest.cookie); guest2.send({ type: "join", name: "Sara" }); await wait(800);
const hello = last(guest2.msgs, "hello");
ok(hello?.rejoined === true && hello.playerId === guest.id, "rejoining with the same account keeps the same seat");

// Host kicks the guest
host.send({ type: "host", command: "kick", playerId: guest.id }); await wait(800);
ok(last(guest2.msgs, "kicked") !== undefined, "the kicked phone gets a kicked message");
ok(last(host.msgs, "lobby").players.length === 1, "the kicked player is gone from the lobby");

// A non-host cannot kick
const intruder = await newClient(base, code); intruder.send({ type: "join", name: "Intruder" }); await wait(400);
intruder.send({ type: "host", command: "kick", playerId: host.id }); await wait(500);
ok(last(intruder.msgs, "error")?.message === "not_allowed", "a non-host cannot kick");

for (const c of [host, guest2, intruder]) try { c.ws.close(); } catch {}
await wait(200); process.exit();
