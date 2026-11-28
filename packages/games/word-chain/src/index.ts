import { normaliseAnswer } from "@pingo/engine";

// سلسلة الكلمات (word chain). Players take turns saying a word out loud and typing it. Each word must start with the
// last letter of the word before it, and no word may repeat. A wrong or repeated word costs a life. The last player
// with lives left wins. Words are checked by rule only (the host can call a timeout).

export const LIVES = 3;
export interface WordChainState {
  players: { id: string; name: string }[];
  lives: Record<string, number>;
  order: string[];              // the players still in the chain, in turn order
  turn: number;                 // index into order
  lastLetter: string | null;    // the letter the next word must start with (null = anything)
  used: string[];               // normalised words already said
  history: { playerId: string; text: string; ok: boolean }[];
  done: boolean;
  winner: string | null;
}

export type SetupResult = { ok: true; state: WordChainState } | { ok: false; error: "too_few_players" };

export function setup(players: { id: string; name: string }[]): SetupResult {
  if (players.length < 2) return { ok: false, error: "too_few_players" };
  return {
    ok: true,
    state: {
      players, lives: Object.fromEntries(players.map((p) => [p.id, LIVES])), order: players.map((p) => p.id),
      turn: 0, lastLetter: null, used: [], history: [], done: false, winner: null,
    },
  };
}

// The letter a word ends with, after normalising Arabic and English spelling.
export function lastLetterOf(word: string): string {
  const n = normaliseAnswer(word).replace(/ /g, "");
  return n.slice(-1);
}
export function firstLetterOf(word: string): string {
  return normaliseAnswer(word).replace(/ /g, "").slice(0, 1);
}

function loseLife(s: WordChainState, id: string) {
  s.lives[id] -= 1;
  if (s.lives[id] <= 0) {
    s.order = s.order.filter((x) => x !== id);
    if (s.turn >= s.order.length) s.turn = 0;
  }
  if (s.order.length <= 1) {
    s.done = true;
    s.winner = s.order[0] ?? null;
  }
}

function advance(s: WordChainState) {
  if (!s.done) s.turn = (s.turn + 1) % s.order.length;
}

export interface Ctx { now: number }

export function act(state: WordChainState, actor: string, isHost: boolean, action: string, payload: unknown, _ctx: Ctx): WordChainState | null {
  if (state.done) return null;
  const s = JSON.parse(JSON.stringify(state)) as WordChainState;
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const current = s.order[s.turn];
  let ok = false;
  switch (action) {
    case "word": {
      if (actor !== current || typeof p.text !== "string") break;
      const text = p.text.trim().slice(0, 30);
      const key = normaliseAnswer(text).replace(/ /g, "");
      if (!key) break;
      const startsRight = s.lastLetter === null || firstLetterOf(text) === s.lastLetter;
      const fresh = !s.used.includes(key);
      const valid = startsRight && fresh && key.length >= 2;
      s.history.push({ playerId: actor, text, ok: valid });
      if (valid) {
        s.used.push(key);
        s.lastLetter = lastLetterOf(text);
        advance(s);
      } else {
        loseLife(s, actor);
        if (!s.done) advance(s);
      }
      ok = true;
      break;
    }
    case "timeout": // the host: the current player ran out of time
      if (!isHost) break;
      s.history.push({ playerId: current, text: "", ok: false });
      loseLife(s, current);
      if (!s.done) advance(s);
      ok = true;
      break;
    case "end":
      if (!isHost) break;
      s.done = true;
      ok = true;
      break;
  }
  return ok ? s : null;
}

export interface WordChainHostView {
  game: "wordChain"; kind: "table";
  players: { id: string; name: string; lives: number; playing: boolean; current: boolean }[];
  lastLetter: string | null;
  history: { name: string; text: string; ok: boolean }[];
  done: boolean;
  winner: string | null;
}
export interface WordChainPlayerView extends Omit<WordChainHostView, "kind"> {
  kind: "player";
  me: { id: string; lives: number; isMyTurn: boolean };
}

function base(s: WordChainState): WordChainHostView {
  const name = (id: string) => s.players.find((p) => p.id === id)?.name ?? "";
  const current = s.order[s.turn];
  return {
    game: "wordChain", kind: "table",
    players: s.players.map((p) => ({ id: p.id, name: p.name, lives: s.lives[p.id], playing: s.order.includes(p.id), current: !s.done && current === p.id })),
    lastLetter: s.lastLetter,
    history: s.history.slice(-8).map((h) => ({ name: name(h.playerId), text: h.text, ok: h.ok })),
    done: s.done,
    winner: s.winner,
  };
}

export function hostView(s: WordChainState): WordChainHostView { return base(s); }

export function playerView(s: WordChainState, id: string): WordChainPlayerView | WordChainHostView {
  if (!s.players.some((p) => p.id === id)) return base(s);
  return { ...base(s), kind: "player", me: { id, lives: s.lives[id], isMyTurn: !s.done && s.order[s.turn] === id } };
}
