import { newClient, randomRoom } from "./session.mjs";
// Answer Right (جاوب صح) over real sockets: buzz, judge, board, final. Usage: node tests/e2e/seen-jeem.mjs ws://localhost:8787 ROOM
const base = process.argv[2] ?? "ws://localhost:8787";
const room = process.argv[3] ?? randomRoom();
const W = Number(process.env.WAIT ?? 1);
const wait = (ms) => new Promise((r) => setTimeout(r, ms * W));
const ok = (cond, label) => { console.log(`${cond ? "PASS" : "FAIL"} ${label}`); if (!cond) process.exitCode = 1; };
const last = (c, t) => c.msgs.filter((m) => m.type === t).at(-1);

const tv = await newClient(base, room); tv.send({ type: "watch", token: crypto.randomUUID(), claimHost: true });
const phones = [];
for (const n of ["Osama", "عمر", "Sara", "ليلى"]) { const c = await newClient(base, room); c.send({ type: "join", name: n }); phones.push(c); }
await wait(700);
tv.send({ type: "start", game: "seenJeem", config: { teams: 2, quickCount: 3, doubles: 1, quick: true, board: true, final: true } });
await wait(700);
let v = last(tv, "game").view;
ok(v.round === "quick" && v.current.stage === "buzz", "quick-fire starts with buzzers open");
ok(v.current.answer === null && !("options" in v.current.question), "TV shows the question only: no options, no answer");
ok(phones.every((p) => !JSON.stringify(last(p, "game").view).includes('"options"')), "phones never receive answer options");
const buzzer = phones.find((p) => last(p, "game").view.canBuzz);
buzzer.send({ type: "action", action: "buzz" }); await wait(500);
ok(last(tv, "game").view.current.answering?.playerId === buzzer.id, "the first buzz wins");
buzzer.send({ type: "action", action: "answer", payload: { option: 0 } }); await wait(300);
ok(last(buzzer, "error")?.message === "not_allowed", "a phone cannot answer by tapping");
tv.send({ type: "action", action: "judge", payload: { correct: true } }); await wait(500);
ok(last(tv, "game").view.current.stage === "revealed" && last(tv, "game").view.teams.some((t) => t.score === 100), "host marks it right: the team scores");
tv.send({ type: "action", action: "skipRound" }); await wait(500);
ok(last(tv, "game").view.round === "board", "moves to the board");
tv.send({ type: "action", action: "pick", payload: { category: 0, row: 2 } }); await wait(500);
ok(last(tv, "game").view.current?.answering !== null, "the board team answers the picked cell");
tv.send({ type: "action", action: "skipRound" }); await wait(500);
ok(last(tv, "game").view.round === "final" && last(tv, "game").view.final.stage === "wager", "final starts with wagers");
for (const p of phones) p.send({ type: "action", action: "wager", payload: { amount: 0 } }); await wait(400);
tv.send({ type: "action", action: "next" }); await wait(400);
tv.send({ type: "action", action: "next" }); await wait(400);
ok(last(tv, "game").view.final.stage === "judge", "teams answer out loud, then the host judges");
tv.send({ type: "action", action: "finalJudge", payload: { teamId: "t1", correct: true } });
tv.send({ type: "action", action: "finalJudge", payload: { teamId: "t2", correct: true } });
await wait(300); tv.send({ type: "action", action: "next" }); await wait(400);
ok(last(tv, "game").view.round === "done" && last(tv, "game").view.winners.length >= 1, "the game ends with a winner");
for (const c of [tv, ...phones]) try { c.ws.close(); } catch {}
await wait(200); process.exit();
