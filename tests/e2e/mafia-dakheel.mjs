import { newClient, randomRoom } from "./session.mjs";
const base = process.argv[2] ?? "ws://localhost:8787";
const room = process.argv[3] ?? randomRoom();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (cond, label) => { console.log(`${cond ? "PASS" : "FAIL"} ${label}`); if (!cond) process.exitCode = 1; };
const last = (c, t) => c.msgs.filter((m) => m.type === t).at(-1);

const tv = await newClient(base, room); tv.send({ type: "watch", token: crypto.randomUUID(), claimHost: true });
const phones = [];
for (const name of ["Osama", "عمر", "Sara", "ليلى", "Basel", "Hamza", "Noor"]) {
  const p = await newClient(base, room); p.name = name; p.send({ type: "join", name }); phones.push(p);
}
await wait(900);
// Mafia: narrator = Osama, 2 mafia + 1 secret mafia + sheikh + queen
const narrator = phones[0];
phones[1].send({ type: "start", game: "mafia", config: { counts: { mafia: 2 }, narratorId: narrator.id } });
await wait(500);
ok(last(phones[1], "error")?.message === "not_allowed", "a phone cannot start a game");
tv.send({ type: "start", game: "mafia", config: { counts: { mafia: 1, secretMafia: 1, sheikh: 1, queen: 1 }, narratorId: narrator.id } });
await wait(900);
const tvView = last(tv, "game").view;
ok(tvView.game === "mafia" && !JSON.stringify(tvView).includes('"role"'), "TV gets no roles");
const nv = last(narrator, "game").view;
ok(nv.kind === "narrator" && nv.players.length === 6 && nv.players.every((p) => p.role), "narrator sees all 6 roles");
const roles = {};
for (const p of phones.slice(1)) {
  const v = last(p, "game").view;
  roles[p.name] = v.role;
  const roleMentions = (JSON.stringify(v).match(/"role"/g) ?? []).length;
  const onMafia = ["mafia", "secretMafia", "mafiaJack"].includes(v.role);
  ok(v.kind === "player" && (onMafia ? v.teammates.length === 1 : v.teammates.length === 0 && roleMentions === 1), `${p.name} sees only allowed info (${v.role})`);
}
const counted = Object.values(roles);
ok(counted.filter((r) => r === "citizen").length === 2 && counted.includes("sheikh") && counted.includes("queen"), "roles dealt as configured");
narrator.send({ type: "action", action: "setPhase", payload: { phase: "day" } });
narrator.send({ type: "action", action: "toggleAlive", payload: { playerId: phones[2].id } });
phones[3].send({ type: "action", action: "setPhase", payload: { phase: "night" } });
await wait(700);
ok(last(tv, "game").view.phase === "day", "narrator switches to day on the TV");
ok(last(tv, "game").view.players.find((p) => p.id === phones[2].id).alive === false, "narrator marks a death; TV shows it");
ok(last(phones[3], "error")?.message === "not_allowed", "a player cannot run the narrator controls");
// Reconnect mid-game keeps the same role (same account, same seat)
const before = last(phones[4], "game").view.role;
phones[4].ws.close(); await wait(500);
const back = await newClient(base, room, phones[4].cookie);
back.send({ type: "join", name: phones[4].name }); await wait(700);
ok(last(back, "game")?.view.role === before, "a phone that drops gets the same role back");
narrator.send({ type: "action", action: "end" }); await wait(500);
ok(last(tv, "game").view.players.every((p) => p.role), "roles revealed on the TV after the end");

// Al-Dakheel: 2 spies, category food
tv.send({ type: "endGame" }); await wait(300);
tv.send({ type: "start", game: "dakheel", config: { categoryId: "food", spies: 2, minutes: 5 } });
await wait(900);
const all = [...phones.slice(0, 4), back, ...phones.slice(5)];
const dv = all.map((p) => last(p, "game").view);
const spies = dv.filter((v) => v.spy);
const words = new Set(dv.filter((v) => !v.spy).map((v) => v.word?.ar));
ok(spies.length === 2, "2 spies as chosen by the host");
ok(spies.every((v) => !v.word && !JSON.stringify(v).includes("items")), "spies get no word and no list");
ok(words.size === 1 && !words.has(undefined), "everyone else shares one word");
const tvd = last(tv, "game").view;
ok(tvd.category.en === "Food & drinks" && !tvd.word && !tvd.spies, "TV shows the category only");
phones[1].send({ type: "action", action: "reveal" }); await wait(400);
ok(!last(tv, "game").view.revealed, "a phone cannot reveal");
tv.send({ type: "action", action: "reveal" }); await wait(500);
ok(last(tv, "game").view.spies.length === 2 && last(tv, "game").view.word, "host reveal shows spies and word");
for (const c of [tv, back, ...phones]) try { c.ws.close(); } catch {}
await wait(200); process.exit();
