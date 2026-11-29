import { matchAnswer, unseenFirst, type Rng } from "@pingo/engine";
import { CARDS, type Card, type CardCategory } from "./cards";

// أنا مين (who am I): each player holds a secret card that only the others can see. Players ask yes/no questions
// out loud. The first player who says "I know" guesses; the host marks it right (one point, new round) or wrong
// (that player is out for the round). A player's own card is never sent to their own phone.

// Settings (design: setups, Who am I): rounds, a card category ("all" = every card), and the guess time: how long a
// player has to say their answer after pressing "I know". Running out counts as a wrong guess.
export type WAICategory = "all" | CardCategory;
export const CATEGORIES: WAICategory[] = ["all", "people", "things", "places", "animals"];
// askMode: "aloud" = questions and guesses out loud, the host judges; "typed" = questions are sent to a player who
// answers Yes or No on their phone, and the guess is typed and checked against the card (the host can still judge).
export type AskMode = "aloud" | "typed";
// questions: how many questions each player may ask about their own card (3 or 5). teamHint: a teammate-free hint: any
// other player may give the card holder one word about their card (once per card); off = no hints.
export interface WAIConfig { rounds: number; category?: WAICategory; guessSeconds?: number; askMode?: AskMode; questions?: 3 | 5; teamHint?: boolean }
export const parseConfig = (raw: unknown): WAIConfig => {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const clamp = (v: unknown, min: number, max: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : d);
  const category = CATEGORIES.includes(r.category as WAICategory) ? (r.category as WAICategory) : "all";
  return {
    rounds: clamp(r.rounds, 1, 10, 3), category, guessSeconds: clamp(r.guessSeconds, 15, 120, 45), askMode: r.askMode === "typed" ? "typed" : "aloud",
    questions: r.questions === 3 ? 3 : 5, teamHint: r.teamHint !== false,
  };
};
const poolOf = (config: WAIConfig): Card[] => {
  const c = config.category ?? "all";
  return c === "all" ? CARDS : CARDS.filter((x) => x.category === c);
};

export interface WAIState {
  config: WAIConfig;
  players: { id: string; name: string }[];
  scores: Record<string, number>;
  cards: Record<string, Card>;     // playerId → their secret card
  guesser: string | null;         // who said "I know" this round
  out: string[];                  // players whose guess was wrong this round
  round: number;
  done: boolean;
  guessEndsAt?: number;           // when the guesser's time to answer runs out
  questions?: { from: string; to: string; text: string; answer: "yes" | "no" | null }[];   // typed mode, this round
  lastGuess?: { by: string; text: string; correct: boolean; card: Card } | null;          // typed mode
  avoid: string[];                // keys of cards seen before this game (other games)
  used: string[];                 // keys of cards dealt in this game
  asked: Record<string, number>;  // questions each player has asked about their own card (this card)
  hints: Record<string, string[]>; // hints given to each card holder (this card), shown to that holder only
}

export type SetupResult = { ok: true; state: WAIState } | { ok: false; error: "too_few_players" };

export const cardKey = (c: Card) => "card:" + c.en;

function deal(players: { id: string }[], rng: Rng, avoid: ReadonlySet<string>, pool: Card[]): Record<string, Card> {
  // a small category is topped up from every card, so each player still gets a different card
  const ordered = unseenFirst(pool, cardKey, avoid, rng);
  const extra = pool.length >= players.length ? [] : unseenFirst(CARDS.filter((c) => !pool.includes(c)), cardKey, avoid, rng);
  return Object.fromEntries([...ordered, ...extra].slice(0, players.length).map((c, i) => [players[i].id, c]));
}

// Deals a fresh set of cards and remembers them, so a card does not come back in this game until the list runs out.
function dealTo(s: WAIState, rng: Rng) {
  s.cards = deal(s.players, rng, new Set([...s.avoid, ...s.used]), poolOf(s.config));
  s.questions = [];
  s.asked = {};
  s.hints = {};
  s.used.push(...Object.values(s.cards).map(cardKey));
}

export function setup(players: { id: string; name: string }[], config: WAIConfig, rng: Rng, avoid: ReadonlySet<string> = new Set()): SetupResult {
  if (players.length < 2) return { ok: false, error: "too_few_players" };
  const s: WAIState = {
    config, players, scores: Object.fromEntries(players.map((p) => [p.id, 0])), cards: {}, guesser: null, out: [], round: 1, done: false,
    avoid: [...avoid], used: [], asked: {}, hints: {},
  };
  dealTo(s, rng);
  return { ok: true, state: s };
}

export interface Ctx { rng: Rng; now?: number }

// A wrong guess (or running out of time): that player is out for the round. If everyone is out, new cards.
function wrongGuess(s: WAIState, rng: Rng) {
  s.out.push(s.guesser!);
  s.guesser = null;
  s.guessEndsAt = undefined;
  if (s.out.length >= s.players.length) {
    dealTo(s, rng);
    s.out = [];
    s.round += 1;
    if (s.round > s.config.rounds) s.done = true;
  }
}

export function act(state: WAIState, actor: string, isHost: boolean, action: string, payload: unknown, ctx: Ctx): WAIState | null {
  if (state.done) return null;
  const s = JSON.parse(JSON.stringify(state)) as WAIState;
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  let ok = false;
  switch (action) {
    case "know": // a player says "I know who I am"
      if (s.guesser || s.out.includes(actor) || !s.players.some((x) => x.id === actor)) break;
      s.guesser = actor;
      s.guessEndsAt = (ctx.now ?? 0) + (s.config.guessSeconds ?? 45) * 1000;
      ok = true;
      break;
    case "ask": { // typed mode: send a yes/no question to another player (one open question at a time)
      const to = p.to;
      if ((s.config.askMode ?? "aloud") !== "typed" || s.out.includes(actor) || !s.players.some((x) => x.id === actor)) break;
      if (typeof to !== "string" || to === actor || !s.players.some((x) => x.id === to) || typeof p.text !== "string") break;
      const text = p.text.trim().slice(0, 80);
      if (!text || (s.questions ?? []).some((q) => q.from === actor && q.answer === null)) break;
      s.questions = [...(s.questions ?? []), { from: actor, to, text, answer: null }];
      ok = true;
      break;
    }
    case "answer": { // typed mode: the player asked answers Yes or No (the oldest open question to them)
      const q = (s.questions ?? []).find((x) => x.to === actor && x.answer === null);
      if (!q || typeof p.yes !== "boolean") break;
      q.answer = p.yes ? "yes" : "no";
      ok = true;
      break;
    }
    case "guess": { // typed mode: the player who said "I know" types their guess; it is checked against their card
      if ((s.config.askMode ?? "aloud") !== "typed" || actor !== s.guesser || typeof p.text !== "string") break;
      const text = p.text.trim().slice(0, 40);
      if (!text) break;
      const card = s.cards[actor];
      const correct = matchAnswer(text, [{ index: 0, spellings: [card.ar, card.en] }]) === 0;
      s.lastGuess = { by: actor, text, correct, card };
      if (correct) {
        s.scores[actor] += 1;
        dealTo(s, ctx.rng);
        s.guesser = null;
        s.guessEndsAt = undefined;
        s.out = [];
        s.round += 1;
        if (s.round > s.config.rounds) s.done = true;
      } else {
        wrongGuess(s, ctx.rng);
      }
      ok = true;
      break;
    }
    case "tally": { // a player asked a question out loud about their own card: counted here, up to the limit
      if (s.config.askMode === "typed" || s.out.includes(actor) || !s.players.some((x) => x.id === actor)) break;
      if ((s.asked[actor] ?? 0) >= (s.config.questions ?? 5)) break;
      s.asked[actor] = (s.asked[actor] ?? 0) + 1;
      ok = true;
      break;
    }
    case "hint": { // another player gives the card holder one word about their card (once per card); the holder alone sees it
      const to = p.to;
      if (s.config.teamHint === false || typeof to !== "string" || to === actor || !s.players.some((x) => x.id === to) || !s.players.some((x) => x.id === actor)) break;
      if (s.out.includes(actor) || (s.hints[to] ?? []).length >= 1 || typeof p.text !== "string" || !/^\S+$/.test(p.text.trim()) || p.text.trim().length > 20) break;
      s.hints[to] = [...(s.hints[to] ?? []), p.text.trim()];
      ok = true;
      break;
    }
    case "judge": // the host marks the guess
      if (!isHost || !s.guesser) break;
      if (p.correct === true) {
        s.scores[s.guesser] += 1;
        dealTo(s, ctx.rng); // a new round: new cards
        s.guesser = null;
        s.guessEndsAt = undefined;
        s.out = [];
        s.round += 1;
        if (s.round > s.config.rounds) s.done = true;
      } else {
        wrongGuess(s, ctx.rng);
      }
      ok = true;
      break;
    case "timeout": // the big screen reports the guess time ran out; the server checks the clock
      if (!isHost || !s.guesser || s.guessEndsAt === undefined || (ctx.now ?? 0) < s.guessEndsAt - 1000) break;
      wrongGuess(s, ctx.rng);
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

export interface WAIHostView {
  game: "whoAmI"; kind: "table";
  players: { id: string; name: string; score: number; out: boolean; guessing: boolean }[];
  round: number;
  rounds: number;
  guesser: string | null;
  guessEndsAt: number;            // 0 when nobody is guessing
  done: boolean;
  winners: string[];
  askMode: AskMode;
  questions: { from: string; to: string; text: string; answer: "yes" | "no" | null }[];   // names, this round
  lastGuess: { by: string; text: string; correct: boolean; card: Card } | null;          // the card is shown once judged
  questionsPerCard: number;       // questions each player may ask per card
  teamHint: boolean;              // whether hints from other players are allowed
}
export interface WAIPlayerView extends Omit<WAIHostView, "kind"> {
  kind: "player";
  me: { id: string; out: boolean; isGuesser: boolean; questionsLeft: number; hints: string[] };
  askedMe: { from: string; text: string } | null;   // typed mode: a question waiting for my Yes or No
  myOpenQuestion: boolean;                          // typed mode: I asked and the answer has not come yet
  canKnow: boolean;
  cardsOfOthers: { id: string; name: string; card: Card }[];   // everyone else's card, but never my own
}

function base(s: WAIState): WAIHostView {
  const best = Math.max(...Object.values(s.scores));
  return {
    game: "whoAmI", kind: "table",
    players: s.players.map((p) => ({ id: p.id, name: p.name, score: s.scores[p.id], out: s.out.includes(p.id), guessing: s.guesser === p.id })),
    round: Math.min(s.round, s.config.rounds),
    rounds: s.config.rounds,
    guesser: s.guesser,
    guessEndsAt: s.guesser ? s.guessEndsAt ?? 0 : 0,
    askMode: s.config.askMode ?? "aloud",
    questions: (s.questions ?? []).slice(-6).map((q) => ({ from: nameOf(s, q.from), to: nameOf(s, q.to), text: q.text, answer: q.answer })),
    lastGuess: s.lastGuess ? { ...s.lastGuess, by: nameOf(s, s.lastGuess.by) } : null,
    done: s.done,
    winners: s.done ? s.players.filter((p) => s.scores[p.id] === best).map((p) => p.id) : [],
    questionsPerCard: s.config.questions ?? 5,
    teamHint: s.config.teamHint !== false,
  };
}

const nameOf = (s: WAIState, id: string) => s.players.find((p) => p.id === id)?.name ?? "";

export function hostView(s: WAIState): WAIHostView { return base(s); }

export function playerView(s: WAIState, id: string): WAIPlayerView | WAIHostView {
  if (!s.players.some((p) => p.id === id)) return base(s);
  return {
    ...base(s),
    kind: "player",
    me: { id, out: s.out.includes(id), isGuesser: s.guesser === id, questionsLeft: Math.max(0, (s.config.questions ?? 5) - (s.asked[id] ?? 0)), hints: s.hints[id] ?? [] },
    canKnow: !s.done && !s.guesser && !s.out.includes(id),
    askedMe: (() => {
      const q = (s.questions ?? []).find((x) => x.to === id && x.answer === null);
      return q ? { from: nameOf(s, q.from), text: q.text } : null;
    })(),
    myOpenQuestion: (s.questions ?? []).some((x) => x.from === id && x.answer === null),
    cardsOfOthers: s.players.filter((p) => p.id !== id).map((p) => ({ id: p.id, name: p.name, card: s.cards[p.id] })),
  };
}
