import { makeTeams, type Rng } from "@pingo/engine";
import { QUESTION_BY_ID, QUESTIONS, SJ_CATEGORIES, letterPattern, toDotless, type Question, type Text } from "@pingo/game-seen-jeem";

// جاوب بالرقم (answer by number): a board of 6 categories × 3 values (200 / 400 / 600), two teams.
// The team on turn picks a number; the spoken answer is marked by the host, same as Answer Right.

// Each category has two cells per value, so each team can answer one of each: 200, 200, 400, 400, 600, 600.
export const ROW_VALUES = [200, 200, 400, 400, 600, 600] as const;
const ROW_LEVEL: number[] = [1, 1, 3, 3, 5, 5]; // 200 → easy, 400 → medium, 600 → hard
const LEVELS = [1, 3, 5];
export const CATEGORY_COUNT = 6;
export const TEAM_COUNT = 2;

// answerSeconds: how long the team on turn has to answer out loud (15, 30 or 45). Running out reveals nobody.
export const ANSWER_SECONDS = [15, 30, 45] as const;
export interface BQConfig { categories: string[]; names: string[]; answerSeconds: number }

const askable = (q: Question) => q.type !== "clues";

// Categories that have a question at every row's difficulty.
export const PLAYABLE_CATEGORIES = SJ_CATEGORIES.filter((c) =>
  LEVELS.every((d) => QUESTIONS.filter((q) => q.category === c.id && q.difficulty === d && askable(q)).length >= 2),
).map((c) => c.id);

export function parseConfig(raw: unknown): BQConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const categories = Array.isArray(r.categories) ? r.categories.filter((x): x is string => typeof x === "string") : [];
  const names = Array.isArray(r.names) ? r.names.filter((x): x is string => typeof x === "string").map((x) => x.trim().slice(0, 16)) : [];
  const secs = typeof r.answerSeconds === "number" && (ANSWER_SECONDS as readonly number[]).includes(r.answerSeconds) ? r.answerSeconds : 30;
  return { categories, names, answerSeconds: secs };
}

export interface BQTeam { id: string; name: string; members: string[]; colour: number; score: number }
interface Cell { qid: string; value: number; used: boolean }
interface Current {
  qid: string; value: number; cell: [number, number];
  stage: "answer" | "revealed";   // the picking team's question, answered out loud
  answering: { teamId: string; playerId: string | null } | null;
  winner: string | null;          // the team the host picked as correct (null = nobody)
  shown: boolean;                 // the host showed the answer on the TV
  endsAt?: number;                // when the team's time to answer runs out (0 / missing = no timer)
  double?: boolean;               // the team used ×2 on this question: a correct answer is worth double
  called?: boolean;               // the team used Call: the question went to the other team
}

// Lifelines: each team may use each one once in a game. Run skips the question (no points, the turn passes);
// Call hands the question to the other team; ×2 doubles this question's points.
export interface Lifelines { run: boolean; call: boolean; double: boolean }

export interface BQState {
  players: { id: string; name: string }[];
  teams: BQTeam[];
  categories: string[];
  cells: Cell[][];          // cells[category][row]
  turn: number;             // index into teams
  current: Current | null;
  done: boolean;
  lifelines?: Record<string, Lifelines>;   // missing in games saved before lifelines existed: all unused
  answerSeconds?: number;                  // from the setup; missing in older games: 30
  armedDouble?: boolean;                   // ×2 was used before the cell was picked: the next question is doubled
}

export type SetupResult = { ok: true; state: BQState } | { ok: false; error: "too_few_players" | "bad_categories" | "not_enough_questions" };

// `exclude`: question ids this board must not use (a logged-in player's already-seen questions). If the bank runs
// out for a cell, the exclusion is dropped for that cell so the board can still be filled.
export function setup(players: { id: string; name: string }[], config: BQConfig, rng: Rng, exclude: ReadonlySet<string> = new Set()): SetupResult {
  if (players.length < TEAM_COUNT) return { ok: false, error: "too_few_players" };
  const cats = config.categories;
  if (cats.length !== CATEGORY_COUNT || new Set(cats).size !== CATEGORY_COUNT || !cats.every((c) => PLAYABLE_CATEGORIES.includes(c))) {
    return { ok: false, error: "bad_categories" };
  }
  const used = new Set<string>();
  const cells: Cell[][] = [];
  for (const c of cats) {
    const column: Cell[] = [];
    for (let row = 0; row < ROW_VALUES.length; row++) {
      let pool = QUESTIONS.filter((q) => q.category === c && q.difficulty === ROW_LEVEL[row] && askable(q) && !used.has(q.id) && !exclude.has(q.id));
      if (pool.length === 0) pool = QUESTIONS.filter((q) => q.category === c && q.difficulty === ROW_LEVEL[row] && askable(q) && !used.has(q.id));
      pool = rng.shuffle(pool);
      if (!pool.length) return { ok: false, error: "not_enough_questions" };
      used.add(pool[0].id);
      column.push({ qid: pool[0].id, value: ROW_VALUES[row], used: false });
    }
    cells.push(column);
  }
  const names = [0, 1].map((i) => config.names[i] || `${"الفريق"} ${i + 1}`);
  const teams = makeTeams(players.map((p) => p.id), TEAM_COUNT, rng).map((t, i) => ({ id: t.id, name: names[i], members: t.members, colour: i, score: 0 }));
  const lifelines = Object.fromEntries(teams.map((t) => [t.id, { run: false, call: false, double: false }]));
  return { ok: true, state: { players, teams, categories: cats, cells, turn: 0, current: null, done: false, lifelines, answerSeconds: config.answerSeconds } };
}

const teamOf = (s: BQState, playerId: string) => s.teams.find((t) => t.members.includes(playerId)) ?? null;
const otherTeam = (s: BQState, teamId: string) => s.teams.find((t) => t.id !== teamId)!;

export interface Ctx { now: number }

export function act(state: BQState, actor: string, isHost: boolean, action: string, payload: unknown, ctx: Ctx): BQState | null {
  if (state.done) return null;
  const s = JSON.parse(JSON.stringify(state)) as BQState;
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const c = s.current;
  let ok = false;
  switch (action) {
    case "pick": { // the team on turn picks a number (any of its phones), or the host does
      const ci = p.category, ri = p.row;
      if (c || typeof ci !== "number" || typeof ri !== "number") break;
      const cell = s.cells[ci]?.[ri];
      if (!cell || cell.used) break;
      const turnTeam = s.teams[s.turn];
      if (!isHost && !turnTeam.members.includes(actor)) break;
      const doubled = !!s.armedDouble;
      s.armedDouble = false;
      s.current = {
        qid: cell.qid, value: doubled ? cell.value * 2 : cell.value, double: doubled, cell: [ci, ri], stage: "answer",
        answering: { teamId: turnTeam.id, playerId: null }, winner: null, shown: false,
        endsAt: (ctx.now) + (s.answerSeconds ?? 30) * 1000,
      };
      ok = true;
      break;
    }
    case "lifeline": { // the team on turn (any member, or the host) uses one lifeline on the question being answered
      const kind = p.kind;
      if (kind !== "run" && kind !== "call" && kind !== "double") break;
      const turnTeam = s.teams[s.turn];
      if (!isHost && !turnTeam.members.includes(actor)) break;
      s.lifelines ??= Object.fromEntries(s.teams.map((t) => [t.id, { run: false, call: false, double: false }]));
      const ll = s.lifelines[turnTeam.id];
      if (ll[kind]) break;
      // ×2 is used before the cell is chosen; Run and Call are used on the question being answered.
      if (kind === "double") {
        if (c !== null || s.armedDouble) break;
      } else if (!c || c.stage !== "answer" || c.winner !== null) break;
      ll[kind] = true;
      if (kind === "double") {
        s.armedDouble = true;
      } else if (kind === "run") {
        s.cells[c!.cell![0]][c!.cell![1]].used = true;   // skipped: nobody scores this cell
        s.turn = (s.turn + 1) % TEAM_COUNT;
        s.current = null;
        if (s.cells.every((col) => col.every((cell) => cell.used))) s.done = true;
      } else {
        c!.called = true;
        c!.answering = { teamId: otherTeam(s, turnTeam.id).id, playerId: null };
      }
      ok = true;
      break;
    }
    case "timeout": // the big screen reports that the time ran out; the server checks the clock. Nobody scores.
      if (!isHost || !c || c.stage !== "answer" || c.winner !== null || !c.endsAt || ctx.now < c.endsAt - 1000) break;
      c.stage = "revealed";
      c.answering = null;
      ok = true;
      break;
    case "show": // the host shows the answer inside the question
      if (!isHost || !c) break;
      c.shown = true;
      ok = true;
      break;
    case "award": { // the host picks which team answered correctly, or nobody (null)
      if (!isHost || !c || c.stage !== "answer") break;
      const teamId = p.teamId;
      if (teamId === null) { c.winner = null; c.stage = "revealed"; ok = true; break; }
      const team = s.teams.find((t) => t.id === teamId);
      if (!team) break;
      team.score += c.value;   // already doubled when ×2 was armed
      c.winner = team.id;
      c.stage = "revealed";
      ok = true;
      break;
    }
    case "next": {
      if (!isHost || !c || c.stage !== "revealed") break;
      s.cells[c.cell[0]][c.cell[1]].used = true;
      s.turn = (s.turn + 1) % TEAM_COUNT;
      s.current = null;
      if (s.cells.every((col) => col.every((cell) => cell.used))) s.done = true;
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
      s.done = true;
      s.current = null;
      ok = true;
      break;
  }
  return ok ? s : null;
}

// ---------------------------------------------------------------- views

export interface BQPublicQuestion { id: string; type: Question["type"]; text: Text; hint: Text | null; image: string | null }
export interface BQHostView {
  game: "boardQuiz"; kind: "table";
  lifelines: Record<string, Lifelines>;   // per team: which lifelines are used
  armedDouble: boolean;                   // ×2 is armed: the next cell picked is doubled
  teams: { id: string; name: string; members: string[]; colour: number; score: number }[];
  players: { id: string; name: string }[];
  categories: { id: string; ar: string; en: string }[];
  cells: { value: number; used: boolean }[][];
  turn: string;
  current: {
    question: BQPublicQuestion; value: number; cell: [number, number]; stage: Current["stage"];
    answering: Current["answering"]; winner: string | null; answer: Text | null; double: boolean; called: boolean; endsAt: number;
  } | null;
  done: boolean;
  winners: string[];
}
export interface BQPlayerView extends Omit<BQHostView, "kind"> {
  kind: "player";
  me: { id: string; teamId: string | null };
  canPick: boolean;
}

function publicQ(id: string): BQPublicQuestion {
  const q = QUESTION_BY_ID.get(id)!;
  const hint = q.type === "letters" ? { ar: letterPattern(q.a.ar), en: letterPattern(q.a.en) } : q.type === "dotless" ? { ar: toDotless(q.a.ar), en: q.a.en } : null;
  return { id, type: q.type, text: q.q, hint, image: q.image ?? null };
}

export function hostView(s: BQState): BQHostView {
  const best = Math.max(...s.teams.map((t) => t.score));
  const cat = (id: string) => SJ_CATEGORIES.find((c) => c.id === id)!;
  return {
    game: "boardQuiz", kind: "table",
    teams: s.teams,
    players: s.players,
    categories: s.categories.map((id) => ({ id, ar: cat(id).ar, en: cat(id).en })),
    cells: s.cells.map((col) => col.map((c) => ({ value: c.value, used: c.used }))),
    lifelines: s.lifelines ?? Object.fromEntries(s.teams.map((t) => [t.id, { run: false, call: false, double: false }])),
    armedDouble: !!s.armedDouble,
    turn: s.teams[s.turn].id,
    current: s.current ? {
      question: publicQ(s.current.qid), value: s.current.value, cell: s.current.cell, stage: s.current.stage,
      answering: s.current.answering, winner: s.current.winner, double: !!s.current.double, called: !!s.current.called,
      endsAt: s.current.endsAt ?? 0,
      answer: s.current.stage === "revealed" || s.current.shown ? QUESTION_BY_ID.get(s.current.qid)!.a : null,
    } : null,
    done: s.done,
    winners: s.done ? s.teams.filter((t) => t.score === best).map((t) => t.id) : [],
  };
}

export function playerView(s: BQState, id: string): BQPlayerView | BQHostView {
  const base = hostView(s);
  const team = teamOf(s, id);
  if (!team) return base;
  return {
    ...base,
    kind: "player",
    me: { id, teamId: team.id },
    canPick: !s.done && !s.current && s.teams[s.turn].id === team.id,
  };
}

// Every question this board used (for the saved history and the no-repeat rule).
export function questionsUsed(s: BQState): string[] {
  return [...new Set(s.cells.flat().map((c) => c.qid))];
}
