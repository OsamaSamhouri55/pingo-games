import type { Rng } from "@pingo/engine";
import { TILES, POINTS } from "./tiles";

// Word tiles (حروف): a 15 × 15 board, players build words from their rack of seven letters. Every word must be in the
// dictionary. The first word covers the centre square. Points: each letter's value, the centre square doubles the
// first word, and using all seven tiles earns 10 extra points. The game ends when a player has used all tiles and
// the bag is empty, or after everyone has passed twice.

export const SIZE = 15;
export const CENTER = 7;
export const RACK = 7;
export const BINGO = 10;

export type Board = (string | null)[][];
export interface Placement { row: number; col: number; ch: string }
// Settings (design: setups, Letters): turn time and the dictionary check. 2 to 4 players.
export const MAX_PLAYERS = 4;
export interface LettersConfig { turnSeconds: number; dictionary: boolean }
export const DEFAULT_CONFIG: LettersConfig = { turnSeconds: 90, dictionary: true };
export const parseConfig = (raw: unknown): LettersConfig => {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const n = typeof r.turnSeconds === "number" && Number.isFinite(r.turnSeconds) ? Math.round(r.turnSeconds) : 90;
  return { turnSeconds: Math.min(300, Math.max(30, n)), dictionary: typeof r.dictionary === "boolean" ? r.dictionary : true };
};

export interface LettersState {
  config?: LettersConfig;       // missing in games saved before settings existed: the defaults apply
  endsAt?: number;              // when the current turn's time runs out
  players: { id: string; name: string }[];
  board: Board;
  racks: Record<string, string[]>;
  bag: string[];
  scores: Record<string, number>;
  turn: number;
  passes: number;
  moves: { playerId: string; words: string[]; points: number; bingo?: boolean; cells?: [number, number][] }[];
  done: boolean;
  // The last play refused because a word is not in the dictionary. Only that player sees it (the word shows their tiles).
  rejected?: { playerId: string; words: string[] } | null;
}

export type SetupResult = { ok: true; state: LettersState } | { ok: false; error: "too_few_players" | "too_many_players" };

export function freshBag(rng: Rng): string[] {
  return rng.shuffle(TILES.flatMap((t) => Array.from({ length: t.count }, () => t.ch)));
}

export function setup(players: { id: string; name: string }[], rng: Rng, config: LettersConfig = DEFAULT_CONFIG, now = 0): SetupResult {
  if (players.length < 2) return { ok: false, error: "too_few_players" };
  if (players.length > MAX_PLAYERS) return { ok: false, error: "too_many_players" };
  const bag = freshBag(rng);
  const racks: Record<string, string[]> = {};
  for (const p of players) racks[p.id] = bag.splice(0, RACK);
  return {
    ok: true,
    state: {
      config, endsAt: now + config.turnSeconds * 1000,
      players, board: Array.from({ length: SIZE }, () => Array<string | null>(SIZE).fill(null)), racks, bag,
      scores: Object.fromEntries(players.map((p) => [p.id, 0])), turn: 0, passes: 0, moves: [], done: false,
    },
  };
}

// Takes letters from a rack (as a multiset). Returns the remaining rack, or null if a letter is missing.
function takeFromRack(rack: string[], letters: string[]): string[] | null {
  const left = [...rack];
  for (const ch of letters) {
    const i = left.indexOf(ch);
    if (i < 0) return null;
    left.splice(i, 1);
  }
  return left;
}

const inside = (r: number, c: number) => r >= 0 && c >= 0 && r < SIZE && c < SIZE;

// The word running through (row, col) in a direction, as a list of positions and letters.
function run(board: Board, row: number, col: number, dr: number, dc: number) {
  let r = row, c = col;
  while (inside(r - dr, c - dc) && board[r - dr][c - dc]) { r -= dr; c -= dc; }
  const cells: { row: number; col: number; ch: string }[] = [];
  while (inside(r, c) && board[r][c]) { cells.push({ row: r, col: c, ch: board[r][c]! }); r += dr; c += dc; }
  return cells;
}

export interface Ctx { dictionary: { has(word: string): boolean }; now?: number; isHost?: boolean; rng?: Rng }

const settings = (s: LettersState): LettersConfig => s.config ?? DEFAULT_CONFIG;
function nextTurn(s: LettersState, now: number) {
  s.rejected = null;
  s.turn = (s.turn + 1) % s.players.length;
  s.endsAt = now + settings(s).turnSeconds * 1000;
}
function passTurn(s: LettersState, now: number) {
  s.passes += 1;
  nextTurn(s, now);
  if (s.passes >= s.players.length * 2) s.done = true;
}

export function act(state: LettersState, actor: string, action: string, payload: unknown, ctx: Ctx): LettersState | null {
  if (state.done) return null;
  const s = JSON.parse(JSON.stringify(state)) as LettersState;
  const now = ctx.now ?? 0;
  // The big screen reports that the turn's time ran out; the server checks the clock. It counts as a pass.
  if (action === "timeout") {
    if (!ctx.isHost || s.endsAt === undefined || now < s.endsAt - 1000) return null;
    passTurn(s, now);
    return s;
  }
  if (s.players[s.turn].id !== actor) return null;
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;

  if (action === "pass") {
    passTurn(s, now);
    return s;
  }
  // Swap some rack letters for new ones from the bag. Needs a full rack's worth in the bag; it uses up the turn.
  if (action === "exchange") {
    const letters = Array.isArray(p.letters) ? (p.letters as unknown[]).map(String) : [];
    if (!ctx.rng || letters.length === 0 || letters.length > RACK || s.bag.length < RACK) return null;
    const rest = takeFromRack(s.racks[actor], letters);
    if (!rest) return null;
    const fresh = s.bag.splice(0, letters.length);
    s.bag = ctx.rng.shuffle([...s.bag, ...letters]);
    s.racks[actor] = [...rest, ...fresh];
    passTurn(s, now);
    return s;
  }
  if (action !== "play" || !Array.isArray(p.placements)) return null;
  const placements = (p.placements as unknown[]).filter((x): x is Placement => !!x && typeof x === "object")
    .map((x) => ({ row: Number((x as Placement).row), col: Number((x as Placement).col), ch: String((x as Placement).ch) }));
  if (placements.length === 0 || placements.some((x) => !inside(x.row, x.col) || !POINTS[x.ch] || s.board[x.row][x.col])) return null;
  const seen = new Set(placements.map((x) => `${x.row},${x.col}`));
  if (seen.size !== placements.length) return null;

  const rows = new Set(placements.map((x) => x.row));
  const cols = new Set(placements.map((x) => x.col));
  if (rows.size > 1 && cols.size > 1) return null;          // all tiles in one line
  const rest = takeFromRack(s.racks[actor], placements.map((x) => x.ch));
  if (!rest) return null;                                    // letters not in the rack

  // Place the tiles, then check the main word and every cross word.
  const board = s.board.map((r) => [...r]);
  for (const x of placements) board[x.row][x.col] = x.ch;
  const firstMove = s.board.every((r) => r.every((c) => !c));
  const horizontal = rows.size === 1 && placements.length > 1 ? true : rows.size === 1 && cols.size === 1 ? true : false;
  const dr = horizontal ? 0 : 1, dc = horizontal ? 1 : 0;
  const main = run(board, placements[0].row, placements[0].col, dr, dc);
  const mainWord = main.map((c) => c.ch).join("");
  const covered = main.filter((c) => seen.has(`${c.row},${c.col}`)).length;
  if (covered !== placements.length) return null;            // tiles must form one unbroken word
  if (firstMove && !main.some((c) => c.row === CENTER && c.col === CENTER)) return null;
  if (!firstMove && !main.some((c) => !seen.has(`${c.row},${c.col}`)) && placements.every((x) => !adjacentOld(s.board, x.row, x.col))) return null;
  const checkWords = settings(s).dictionary;
  if (mainWord.length < 2) return null;
  // A word missing from the dictionary: tell the player (only them) which, and let them edit or pass.
  const refuse = (words: string[]) => ({ ...state, rejected: { playerId: actor, words } });
  if (checkWords && !ctx.dictionary.has(mainWord)) return refuse([mainWord]);

  const words = [mainWord];
  let points = 0;
  const cells = new Set<string>();
  const scoreCells = (list: { row: number; col: number; ch: string }[]) => list.reduce((n, c) => n + POINTS[c.ch], 0);
  const wordCells = [...main];
  let multiplier = firstMove && main.some((c) => c.row === CENTER && c.col === CENTER) ? 2 : 1;
  points += scoreCells(wordCells) * multiplier;
  wordCells.forEach((c) => cells.add(`${c.row},${c.col}`));
  for (const x of placements) {
    const cross = run(board, x.row, x.col, horizontal ? 1 : 0, horizontal ? 0 : 1);
    if (cross.length > 1) {
      const w = cross.map((c) => c.ch).join("");
      if (checkWords && !ctx.dictionary.has(w)) return refuse([w]);
      words.push(w);
      points += scoreCells(cross) * (firstMove ? 1 : 1);
    }
  }
  const bingo = placements.length === RACK;
  if (bingo) points += BINGO;

  s.board = board;
  s.racks[actor] = rest;
  const need = Math.min(RACK - rest.length, s.bag.length);
  s.racks[actor].push(...s.bag.splice(0, need));
  s.scores[actor] += points;
  s.moves.push({ playerId: actor, words, points, bingo, cells: placements.map((x) => [x.row, x.col]) });
  s.passes = 0;
  if (s.racks[actor].length === 0 && s.bag.length === 0) s.done = true;
  nextTurn(s, now);
  return s;
}

// True if a square next to (row,col) already has a tile.
function adjacentOld(board: Board, row: number, col: number): boolean {
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dr, dc]) => inside(row + dr, col + dc) && !!board[row + dr][col + dc]);
}

export interface LettersHostView {
  game: "letters"; kind: "table";
  board: Board;
  players: { id: string; name: string; score: number; tiles: number; turn: boolean }[];
  bagLeft: number;
  endsAt: number;
  turnSeconds: number;
  dictionary: boolean;
  lastMoves: { name: string; playerId: string; words: string[]; points: number; bingo: boolean }[];
  lastCells: [number, number][];       // the squares filled by the last play, to highlight them
  tilePoints: Record<string, number>;  // what each letter is worth (public)
  moveCount: number;
  done: boolean;
  winners: string[];
}
export interface LettersPlayerView extends Omit<LettersHostView, "kind"> {
  kind: "player";
  me: { id: string; rack: string[]; isMyTurn: boolean; rejected: string[] | null; canExchange: boolean };
}

function base(s: LettersState): LettersHostView {
  const name = (id: string) => s.players.find((p) => p.id === id)?.name ?? "";
  const best = Math.max(...Object.values(s.scores));
  return {
    game: "letters", kind: "table",
    board: s.board,
    players: s.players.map((p, i) => ({ id: p.id, name: p.name, score: s.scores[p.id], tiles: s.racks[p.id].length, turn: !s.done && i === s.turn })),
    bagLeft: s.bag.length,
    endsAt: s.endsAt ?? 0,
    turnSeconds: settings(s).turnSeconds,
    dictionary: settings(s).dictionary,
    lastMoves: s.moves.slice(-5).map((m) => ({ name: name(m.playerId), playerId: m.playerId, words: m.words, points: m.points, bingo: !!m.bingo })),
    lastCells: s.moves[s.moves.length - 1]?.cells ?? [],
    tilePoints: POINTS,
    moveCount: s.moves.length,
    done: s.done,
    winners: s.done ? s.players.filter((p) => s.scores[p.id] === best).map((p) => p.id) : [],
  };
}
export function hostView(s: LettersState): LettersHostView { return base(s); }
export function playerView(s: LettersState, id: string): LettersPlayerView | LettersHostView {
  if (!s.racks[id]) return base(s);
  const isMyTurn = !s.done && s.players[s.turn].id === id;
  return {
    ...base(s), kind: "player",
    me: {
      id, rack: s.racks[id], isMyTurn,
      rejected: isMyTurn && s.rejected?.playerId === id ? s.rejected.words : null,
      canExchange: isMyTurn && s.bag.length >= RACK,
    },
  };
}
export { dictionaryOf, inWordList, STARTER_WORDS } from "./dictionary";
