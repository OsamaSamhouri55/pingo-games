import { newClient, randomRoom } from "./session.mjs";
const base = process.argv[2] ?? "ws://localhost:8787";
const room = process.argv[3] ?? randomRoom();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (cond, label) => { console.log(`${cond ? "PASS" : "FAIL"} ${label}`); if (!cond) process.exitCode = 1; };
const last = (c, t) => c.msgs.filter((m) => m.type === t).at(-1);
const me = (c, id) => last(c, "lobby")?.players.find((p) => p.playerId === id);

// 1. host screen A, then A leaves; screen B takes over. While B is connected, a second screen cannot.
const A = await newClient(base, room); const aId = crypto.randomUUID();
A.send({ type: "watch", token: aId, claimHost: true }); await wait(400);
ok(last(A, "lobby").hostId === aId, "first screen becomes host");
const B0 = await newClient(base, room); const bId = crypto.randomUUID();
B0.send({ type: "watch", token: bId, claimHost: true }); await wait(400);
ok(last(B0, "lobby").hostId === aId, "second screen cannot take host while the first is connected");
A.ws.close(); await wait(600);
const B = await newClient(base, room);
B.send({ type: "watch", token: bId, claimHost: true }); await wait(500);
ok(last(B, "lobby").hostId === bId, "a screen takes over once the old host screen is gone");

// 2. a phone reconnects; the OLD socket closes after the NEW one joined -> must stay connected, one seat
const old = await newClient(base, room); old.send({ type: "join", name: "Osama" }); await wait(400);
const fresh = await newClient(base, room, old.cookie); fresh.send({ type: "join", name: "Osama" }); await wait(400);
old.ws.close(); await wait(700);
ok(me(B, old.id)?.connected === true, "stale close after a reconnect does not mark the phone offline");
ok(last(B, "lobby").players.length === 1, "reconnecting keeps one seat, not two");
fresh.ws.close(); await wait(700);
ok(me(B, old.id)?.connected === false, "closing the last socket marks the phone offline");

// 3. heartbeat ping is answered
const p = await newClient(base, room); p.ws.send('{"type":"ping"}'); await wait(400);
ok(p.msgs.some((m) => m.type === "pong"), "heartbeat ping gets a pong");

// 4. the new host screen can start a game
const ph = [];
for (const n of ["Sara", "عمر", "Lina"]) { const c = await newClient(base, room); c.send({ type: "join", name: n }); ph.push(c); }
await wait(600);
B.send({ type: "start", game: "dakheel", config: { categoryId: "food", spies: 1, minutes: 5 } }); await wait(600);
ok(last(B, "game")?.view?.game === "dakheel", "the new host screen can start a game");
for (const c of [B, B0, p, ...ph]) try { c.ws.close(); } catch {}
await wait(200); process.exit();
