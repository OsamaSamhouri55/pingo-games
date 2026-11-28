import { newClient, randomRoom } from "./session.mjs";
const base = process.argv[2] ?? "ws://localhost:8787";
const room = process.argv[3] ?? randomRoom();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (cond, label) => { console.log(`${cond ? "PASS" : "FAIL"} ${label}`); if (!cond) process.exitCode = 1; };
const last = (c, t) => c.msgs.filter((m) => m.type === t).at(-1);

const tv = await newClient(base, room); tv.send({ type: "watch", token: crypto.randomUUID(), claimHost: true });
const tv2 = await newClient(base, room); tv2.send({ type: "watch", token: crypto.randomUUID(), claimHost: true });
const phones = [];
for (const n of ["Osama", "عمر", "Sara", "ليلى", "Basel"]) { const c = await newClient(base, room); c.send({ type: "join", name: n }); phones.push(c); }
await wait(800);
tv2.send({ type: "start", game: "mafia", config: { mode: "app", counts: { mafia: 1, sheikh: 1 }, rules: { discussionMinutes: 2 } } });
await wait(800);
const tvv = last(tv, "game").view;
ok(tvv.game === "mafiaApp" && tvv.phase === "night" && !JSON.stringify(tvv).includes('"role"'), "a second screen starts app-narrated Mafia; TV shows night, no roles");
const views = phones.map((p) => last(p, "game").view);
ok(views.every((v) => v.kind === "player" && v.me.role), "every phone has a role (no narrator seat)");
ok(views.filter((v) => v.me.role === "mafia").length === 1 && views.filter((v) => v.me.role === "sheikh").length === 1, "roles dealt as configured");
for (const p of phones) {
  // Roles with a night action pick a target first; citizens have nothing to pick and just confirm.
  const pr = last(p, "game").view.night?.prompts?.[0];
  p.send({ type: "action", action: "night", payload: pr ? { [pr.field]: pr.options[0], confirm: true } : { confirm: true } });
  await wait(150);
}
await wait(800);
const day = last(tv, "game").view;
ok(day.phase === "day" && day.nightDeaths.length === 1, `night resolves when all confirm; one death at dawn (${day.nightDeaths.length})`);
const sheikh = phones.find((p) => last(p, "game").view.me.role === "sheikh");
ok(last(sheikh, "game").view.checks.length === 1, "the Sheikh got a check result");
ok(phones.filter((p) => p !== sheikh).every((p) => last(p, "game").view.checks.length === 0), "nobody else sees the check");
phones[0].send({ type: "action", action: "advance" }); await wait(400);
ok(last(tv, "game").view.phase === "day", "a phone cannot move the game on");
tv.send({ type: "action", action: "advance" }); await wait(500);
ok(last(tv, "game").view.phase === "nominate", "the TV moves to nominations");
tv.send({ type: "action", action: "end" }); await wait(500);
ok(last(tv, "game").view.phase === "ended" && last(tv, "game").view.players.every((p) => p.role), "ending reveals every role");
for (const c of [tv, tv2, ...phones]) try { c.ws.close(); } catch {}
await wait(200); process.exit();
