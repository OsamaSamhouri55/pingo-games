import { makeTeams, teamOf, type Rng, type Team } from "@pingo/engine";
import { QUESTION_BY_ID, QUESTIONS } from "@pingo/content/seen-jeem/questions";
import { SJ_CATEGORIES, type SJCategoryId } from "@pingo/content/seen-jeem/categories";
import type { Question, Text } from "@pingo/content/seen-jeem/kit";
import { letterPattern, toDotless } from "@pingo/content/seen-jeem/kit";

export { QUESTIONS, SJ_CATEGORIES };
export type { Question, SJCategoryId, Text };

// Seen Jeem (جاوب صح), as on the show: no answer options. A question is shown on the TV, a team buzzes
// on its phone, and the team answers out loud. The host (or a chosen judge) marks it right or wrong.

export interface SJConfig {
  teams: number;          // 0 = everyone plays alone
  quick: boolean;
  board: boolean;
  final: boolean;
  quickCount: number;
  doubles: number;        // hidden double-value cells on the board
  answerSeconds: number;
  judgeId: string | null; // a player who judges instead of playing (sees the answers)
}

export const DEFAULT_CONFIG: SJConfig = { teams: 2, quick: true, board: true, final: true, quickCount: 10, doubles: 1, answerSeconds: 30, judgeId: null };

const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
const num = (v: unknown, min: number, max: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : d);

export function parseConfig(raw: unknown): SJConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_CONFIG;
  return {
    teams: num(r.teams, 0, 10, d.teams),
    quick: bool(r.quick, d.quick),
    board: bool(r.board, d.board),
    final: bool(r.final, d.final),
    quickCount: num(r.quickCount, 3, 15, d.quickCount),
    doubles: num(r.doubles, 0, 2, d.doubles),
    answerSeconds: num(r.answerSeconds, 10, 90, d.answerSeconds),
    judgeId: typeof r.judgeId === "string" && r.judgeId ? r.judgeId : null,
  };
}

export type Round = "quick" | "board" | "final" | "done";
export interface SJTeam extends Team { score: number }

interface Current {
  qid: string;
  value: number;
  double: boolean;
  stage: "buzz" | "answer" | "revealed";
  answering: { teamId: string; playerId: string | null } | null;
  locked: string[];        // teams that already answered wrong on this question
  endsAt: number;
  winner: string | null;
  shown: boolean;          // the host showed the answer on the TV
  cluesShown: number;      // clue questions: how many clues the host has revealed
  cell: [number, number] | null;
}

interface Cell { qid: string; value: number; double: boolean; used: boolean }

export interface FinalState {
  stage: "wager" | "answer" | "judge" | "done";
  wagers: Record<string, number>;
  judged: Record<string, boolean | null>;
}

export interface SJState {
  config: SJConfig;
  players: { id: string; name: string }[];
  teams: SJTeam[];
  round: Round;
  orders: Record<string, number[]>; // ordering questions: the shuffled display order of the items
  quickQs: string[];
  quickIndex: number;
  board: { categories: SJCategoryId[]; cells: Cell[][]; turn: number } | null; // cells[category][row]
  finalQ: string | null;
  final: FinalState | null;
  current: Current | null;
  lifelines?: Record<string, { run: boolean; call: boolean; double: boolean }>;   // board round, per team, once each
  armedDouble?: boolean;   // ×2 was used before the cell was picked: the next cell is doubled
}

const Q = (id: string): Question => {
  const q = QUESTION_BY_ID.get(id);
  if (!q) throw new Error(`unknown question ${id}`);
  return q;
};
const QUICK_VALUE = 100;

export type SetupResult = { ok: true; state: SJState } | { ok: false; error: "too_few_players" | "no_rounds" | "not_enough_questions" };

// `avoid`: question ids this game must not use (questions a logged-in player has already seen).
// If the bank runs out, the exclusion is dropped for this game so the game can still start.
export function setup(players: { id: string; name: string }[], config: SJConfig, rng: Rng, now: number, avoid: ReadonlySet<string> = new Set()): SetupResult {
  const contestants = players.filter((p) => p.id !== config.judgeId);
  if (contestants.length < 2) return { ok: false, error: "too_few_players" };
  if (!config.quick && !config.board && !config.final) return { ok: false, error: "no_rounds" };
  const teams = makeTeams(contestants.map((p) => p.id), config.teams, rng).map((t) => ({ ...t, score: 0 }));
  if (teams.length < 2) return { ok: false, error: "too_few_players" };

  const used = new Set<string>();
  const take = (keep: (q: Question) => boolean): Question | null => {
    let pool = QUESTIONS.filter((x) => !used.has(x.id) && !avoid.has(x.id) && keep(x));
    if (pool.length === 0) pool = QUESTIONS.filter((x) => !used.has(x.id) && keep(x)); // bank exhausted for this player
    const q = rng.shuffle(pool)[0] ?? null;
    if (q) used.add(q.id);
    return q;
  };

  let board: SJState["board"] = null;
  if (config.board) {
    const levels = [1, 2, 3, 4, 5] as const;
    const eligible = SJ_CATEGORIES.map((c) => c.id).filter((c) => levels.every((d) => QUESTIONS.some((q) => q.category === c && q.difficulty === d)));
    const categories = rng.shuffle(eligible).slice(0, 6);
    if (categories.length < 6) return { ok: false, error: "not_enough_questions" };
    const cells = categories.map((c) => levels.map((d) => ({ qid: take((q) => q.category === c && q.difficulty === d)!.id, value: d * 100, double: false, used: false })));
    const spots = rng.shuffle(cells.flatMap((col, ci) => col.map((_, ri) => [ci, ri] as [number, number])).filter(([, ri]) => ri > 0));
    for (const [ci, ri] of spots.slice(0, config.doubles)) cells[ci][ri].double = true;
    board = { categories, cells, turn: 0 };
  }
  // The final question is answered out loud, so clue questions (revealed one by one) are left out.
  const finalQ = config.final ? (take((q) => q.difficulty === 5 && q.type !== "clues") ?? take((q) => q.difficulty >= 3 && q.type !== "clues"))?.id ?? null : null;
  const quickQs: string[] = [];
  if (config.quick) {
    for (let i = 0; i < config.quickCount; i++) {
      const q = take((x) => x.difficulty <= 3) ?? take(() => true);
      if (q) quickQs.push(q.id);
    }
  }
  if ((config.quick && !quickQs.length) || (config.final && !finalQ)) return { ok: false, error: "not_enough_questions" };

  const orders: Record<string, number[]> = {};
  for (const id of used) {
    const q = Q(id);
    if (q.type === "order") orders[id] = rng.shuffle(q.options.map((_, i) => i));
  }
  const state: SJState = { config, players, teams, round: "quick", orders, quickQs, quickIndex: 0, board, finalQ, final: null, current: null };
  enterRound(state, 0, now);
  return { ok: true, state };
}

function fresh(qid: string, value: number, double: boolean, now: number, answering: Current["answering"], secs: number, cell: Current["cell"] = null): Current {
  return {
    qid, value, double, cell,
    stage: answering ? "answer" : "buzz",
    answering,
    locked: [],
    endsAt: answering ? now + secs * 1000 : 0,
    winner: null,
    shown: false,
    cluesShown: 0,
  };
}

const ORDER: Exclude<Round, "done">[] = ["quick", "board", "final"];

// Moves to the first enabled round at or after `from` in the order quick → board → final.
function enterRound(s: SJState, from: number, now: number) {
  s.current = null;
  for (let i = from; i < ORDER.length; i++) {
    const r = ORDER[i];
    if (r === "quick" && s.quickQs.length) {
      s.round = "quick";
      s.quickIndex = 0;
      s.current = fresh(s.quickQs[0], QUICK_VALUE, false, now, null, s.config.answerSeconds);
      return;
    }
    if (r === "board" && s.board && s.board.cells.some((col) => col.some((c) => !c.used))) {
      s.round = "board";
      return;
    }
    if (r === "final" && s.finalQ) {
      s.round = "final";
      s.final = { stage: "wager", wagers: {}, judged: {} };
      return;
    }
  }
  s.round = "done";
}

const teamById = (s: SJState, id: string) => s.teams.find((t) => t.id === id)!;

// The host (or the judge) marks the answer: a right answer scores; a wrong one opens the buzzers to the others.
function resolve(s: SJState, correct: boolean) {
  const c = s.current;
  if (!c || !c.answering) return;
  const teamId = c.answering.teamId;
  c.answering = null;
  if (correct) {
    teamById(s, teamId).score += c.value;
    c.winner = teamId;
    c.stage = "revealed";
    return;
  }
  c.locked.push(teamId);
  const someoneLeft = s.teams.some((t) => !c.locked.includes(t.id));
  c.stage = someoneLeft && !c.shown ? "buzz" : "revealed";
}

export interface Ctx { now: number; rng: Rng }

export function act(state: SJState, actor: string, isHost: boolean, action: string, payload: unknown, ctx: Ctx): SJState | null {
  if (state.round === "done") return null;
  const s = JSON.parse(JSON.stringify(state)) as SJState;
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const judge = isHost || (!!s.config.judgeId && actor === s.config.judgeId);
  const c = s.current;
  let ok = false;

  switch (action) {
    case "buzz": {
      const team = teamOf(s.teams, actor);
      if (!c || c.stage !== "buzz" || !team || c.locked.includes(team.id)) break;
      c.stage = "answer";
      c.answering = { teamId: team.id, playerId: actor };
      c.endsAt = ctx.now + s.config.answerSeconds * 1000;
      ok = true;
      break;
    }
    case "judge": // the host or judge marks the spoken answer right or wrong
      if (!judge || !c || c.stage !== "answer" || !c.answering) break;
      resolve(s, p.correct === true);
      ok = true;
      break;
    case "timeout": // the server's clock ran out on the answer: the question ends and nobody scores (BIZ-015). The clock is checked here.
      if (!isHost || !c || c.stage !== "answer" || !c.endsAt || ctx.now < c.endsAt - 1000) break;
      c.stage = "revealed";
      c.answering = null;
      ok = true;
      break;
    case "show": // show the answer on the TV while a team is answering
      if (!isHost || !c || c.stage !== "answer") break;
      c.shown = true;
      ok = true;
      break;
    case "clue": // clue questions: reveal the next clue
      if (!isHost || !c || c.stage === "revealed" || Q(c.qid).type !== "clues") break;
      if (c.cluesShown >= (Q(c.qid).clues?.length ?? 0)) break;
      c.cluesShown += 1;
      ok = true;
      break;
    case "reveal": // nobody knows: show the answer and move on
      if (!isHost || !c || c.stage === "revealed") break;
      c.stage = "revealed";
      c.answering = null;
      ok = true;
      break;
    case "pick": { // board: the host taps the cell the team chose
      const b = s.board;
      const ci = p.category, ri = p.row;
      if (!isHost || s.round !== "board" || c || !b || typeof ci !== "number" || typeof ri !== "number") break;
      const cell = b.cells[ci]?.[ri];
      if (!cell || cell.used) break;
      // A double cell is worth twice; a ×2 armed before the pick doubles again, so the two stack to four times.
      const multiplier = (cell.double ? 2 : 1) * (s.armedDouble ? 2 : 1);
      s.armedDouble = false;
      s.current = fresh(cell.qid, cell.value * multiplier, multiplier > 1, ctx.now, { teamId: s.teams[b.turn].id, playerId: null }, s.config.answerSeconds, [ci, ri]);
      ok = true;
      break;
    }
    case "next":
      ok = isHost && next(s, ctx.now);
      break;
    case "skipRound":
      if (!isHost) break;
      enterRound(s, ORDER.indexOf(s.round as Exclude<Round, "done">) + 1, ctx.now);
      ok = true;
      break;
    case "wager": { // final: each team wagers in secret on its phone
      const team = teamOf(s.teams, actor);
      const f = s.final;
      if (s.round !== "final" || !f || f.stage !== "wager" || !team || typeof p.amount !== "number" || !Number.isFinite(p.amount)) break;
      f.wagers[team.id] = Math.min(Math.max(0, team.score), Math.max(0, Math.round(p.amount)));
      ok = true;
      break;
    }
    case "finalJudge": { // final: the host or judge marks each team's spoken answer
      const f = s.final;
      if (!judge || !f || f.stage !== "judge" || typeof p.teamId !== "string" || !(p.teamId in f.judged)) break;
      f.judged[p.teamId] = p.correct === true;
      ok = true;
      break;
    }
    case "lifeline": { // board round, the host's buttons on the TV, for the team on turn: Run, Call or ×2 (once each per team)
      const kind = p.kind;
      const b = s.board;
      if (!isHost || s.round !== "board" || !b) break;
      if (kind !== "run" && kind !== "call" && kind !== "double") break;
      const turnTeam = s.teams[b.turn];
      s.lifelines ??= Object.fromEntries(s.teams.map((t) => [t.id, { run: false, call: false, double: false }]));
      const ll = s.lifelines[turnTeam.id];
      if (ll[kind]) break;
      // ×2 is used before the cell is chosen; Run and Call are used on the question being answered.
      if (kind === "double") {
        if (c !== null || s.armedDouble) break;
      } else if (!c || !c.cell || c.stage === "revealed" || c.winner) break;
      ll[kind] = true;
      if (kind === "double") {
        s.armedDouble = true;
      } else if (kind === "run") {
        b.cells[c!.cell![0]][c!.cell![1]].used = true;   // skipped: nobody scores this cell
        b.turn = (b.turn + 1) % s.teams.length;
        s.current = null;
        if (b.cells.every((col) => col.every((cell) => cell.used))) enterRound(s, 2, ctx.now);
      } else {                                        // Call: the question goes to the other teams' buzzers
        c!.answering = null;
        c!.locked.push(turnTeam.id);
        const someoneLeft = s.teams.some((t) => !c!.locked.includes(t.id));
        c!.stage = someoneLeft && !c!.shown ? "buzz" : "revealed";
      }
      ok = true;
      break;
    }
    case "adjust": { // the host corrects a team's score by 100 (the TV's − / +)
      const team = s.teams.find((t) => t.id === p.teamId);
      if (!isHost || !team || (p.delta !== 100 && p.delta !== -100)) break;
      team.score += p.delta;
      ok = true;
      break;
    }
    case "end":
      if (!isHost) break;
      s.round = "done";
      s.current = null;
      ok = true;
      break;
  }
  return ok ? s : null;
}

function next(s: SJState, now: number): boolean {
  const c = s.current;
  if (s.round === "quick") {
    if (!c || c.stage !== "revealed") return false;
    s.quickIndex += 1;
    if (s.quickIndex < s.quickQs.length) s.current = fresh(s.quickQs[s.quickIndex], QUICK_VALUE, false, now, null, s.config.answerSeconds);
    else enterRound(s, 1, now);
    return true;
  }
  if (s.round === "board" && s.board) {
    if (!c || c.stage !== "revealed" || !c.cell) return false;
    s.board.cells[c.cell[0]][c.cell[1]].used = true;
    s.board.turn = (s.board.turn + 1) % s.teams.length;
    s.current = null;
    if (s.board.cells.every((col) => col.every((cell) => cell.used))) enterRound(s, 2, now);
    return true;
  }
  if (s.round === "final" && s.final) {
    const f = s.final;
    if (f.stage === "wager") {
      for (const t of s.teams) f.wagers[t.id] ??= 0;
      f.stage = "answer";
      return true;
    }
    if (f.stage === "answer") {
      for (const t of s.teams) f.judged[t.id] = null;
      f.stage = "judge";
      return true;
    }
    if (f.stage === "judge") {
      if (Object.values(f.judged).some((v) => v === null)) return false;
      for (const t of s.teams) t.score += f.judged[t.id] ? f.wagers[t.id] ?? 0 : -(f.wagers[t.id] ?? 0);
      f.stage = "done";
      s.round = "done";
      return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------- views
// The answer stays on the server until the host reveals it (or the judge needs it).

export interface PublicQuestion {
  id: string; category: SJCategoryId; type: Question["type"]; text: Text; difficulty: number;
  hint: Text | null;        // letters ("ز _ _ و _") and dotless phrases
  clues: Text[] | null;     // clue questions: the clues revealed so far
  items: Text[] | null;     // ordering questions: the items, in a shuffled order (teams say the right order)
  image: string | null;     // image questions: the picture to show
}
export interface Answer { text: Text }

function hintOf(q: Question): Text | null {
  if (q.type === "letters") return { ar: letterPattern(q.a.ar), en: letterPattern(q.a.en) };
  if (q.type === "dotless") return { ar: toDotless(q.a.ar), en: q.a.en };
  return null;
}

function publicQ(s: SJState, id: string, cluesShown = 0): PublicQuestion {
  const q = Q(id);
  return {
    id, category: q.category, type: q.type, text: q.q, difficulty: q.difficulty, hint: hintOf(q),
    clues: q.type === "clues" ? (q.clues ?? []).slice(0, cluesShown) : null,
    items: q.type === "order" ? s.orders[id].map((i) => q.options[i]) : null,
    image: q.image ?? null,
  };
}
const answerOf = (id: string): Answer => ({ text: Q(id).a });

export interface SJHostView {
  game: "seenJeem"; kind: "table";
  round: Round;
  lifelines: Record<string, { run: boolean; call: boolean; double: boolean }>;   // per team: which are used
  armedDouble: boolean;                   // ×2 is armed: the next cell picked is doubled
  solo: boolean;
  teams: { id: string; members: string[]; colour: number; score: number }[];
  players: { id: string; name: string }[];
  judgeId: string | null;
  quick: { index: number; total: number } | null;
  board: { categories: SJCategoryId[]; cells: { value: number; used: boolean; double: boolean }[][]; turn: string } | null;
  current: {
    question: PublicQuestion; value: number; double: boolean;
    stage: Current["stage"]; answering: Current["answering"]; locked: string[]; endsAt: number;
    winner: string | null; cell: [number, number] | null;
    answer: Answer | null;
  } | null;
  final: {
    stage: FinalState["stage"]; category: SJCategoryId;
    question: PublicQuestion | null;
    wagered: string[];
    results: { teamId: string; wager: number; correct: boolean | null }[] | null;
    answer: Answer | null;
  } | null;
  winners: string[];
}

export interface SJPlayerView extends Omit<SJHostView, "kind"> {
  kind: "player";
  me: { id: string; teamId: string | null; judge: boolean };
  canBuzz: boolean;
  judgeAnswer: Answer | null;
  myWager: number | null;
  maxWager: number;
}

export function hostView(s: SJState): SJHostView {
  const c = s.current;
  const f = s.final;
  const best = Math.max(...s.teams.map((t) => t.score));
  return {
    game: "seenJeem", kind: "table",
    round: s.round,
    lifelines: s.lifelines ?? Object.fromEntries(s.teams.map((t) => [t.id, { run: false, call: false, double: false }])),
    armedDouble: !!s.armedDouble,
    solo: s.config.teams === 0,
    teams: s.teams.map((t) => ({ id: t.id, members: t.members, colour: t.colour, score: t.score })),
    players: s.players,
    judgeId: s.config.judgeId,
    quick: s.round === "quick" ? { index: s.quickIndex, total: s.quickQs.length } : null,
    board: s.board && s.round === "board"
      ? {
          categories: s.board.categories,
          cells: s.board.cells.map((col, ci) => col.map((cell, ri) => ({
            value: cell.value, used: cell.used,
            double: cell.double && (cell.used || (c?.cell?.[0] === ci && c.cell[1] === ri)),
          }))),
          turn: s.teams[s.board.turn].id,
        }
      : null,
    current: c
      ? {
          question: publicQ(s, c.qid, c.cluesShown), value: c.value, double: c.double, stage: c.stage, answering: c.answering,
          locked: c.locked, endsAt: c.endsAt, winner: c.winner, cell: c.cell,
          answer: c.stage === "revealed" || c.shown ? answerOf(c.qid) : null,
        }
      : null,
    final: f && s.finalQ
      ? {
          stage: f.stage,
          category: Q(s.finalQ).category,
          question: f.stage === "wager" ? null : publicQ(s, s.finalQ),
          wagered: Object.keys(f.wagers),
          results: f.stage === "judge" || f.stage === "done"
            ? s.teams.map((t) => ({ teamId: t.id, wager: f.wagers[t.id] ?? 0, correct: f.judged[t.id] ?? null }))
            : null,
          answer: f.stage === "judge" || f.stage === "done" ? answerOf(s.finalQ) : null,
        }
      : null,
    winners: s.round === "done" ? s.teams.filter((t) => t.score === best).map((t) => t.id) : [],
  };
}

export function playerView(s: SJState, id: string): SJPlayerView | SJHostView {
  const base = hostView(s);
  const isJudge = s.config.judgeId === id;
  const team = teamOf(s.teams, id);
  if (!team && !isJudge) return base; // joined late: watch only
  const c = s.current;
  const f = s.final;
  let judgeAnswer: Answer | null = null;
  if (isJudge) {
    if (c) judgeAnswer = answerOf(c.qid);
    else if (f && s.finalQ && f.stage !== "wager") judgeAnswer = answerOf(s.finalQ);
  }
  return {
    ...base,
    kind: "player",
    me: { id, teamId: team?.id ?? null, judge: isJudge },
    canBuzz: !!team && !!c && c.stage === "buzz" && !c.locked.includes(team.id),
    judgeAnswer,
    myWager: team && f ? f.wagers[team.id] ?? null : null,
    maxWager: team ? Math.max(0, team.score) : 0,
  };
}

// Shared with the board game (جاوب بالرقم): the same bank, the same answer-hint formats.
export { QUESTION_BY_ID } from "@pingo/content/seen-jeem/questions";
export { letterPattern, toDotless } from "@pingo/content/seen-jeem/kit";

// Every question this game used, so a logged-in player's history can be saved and never repeated.
export function questionsUsed(s: SJState): string[] {
  const ids = [...s.quickQs, ...(s.finalQ ? [s.finalQ] : [])];
  if (s.board) ids.push(...s.board.cells.flat().map((c) => c.qid));
  return [...new Set(ids)];
}
