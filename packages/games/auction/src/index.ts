import type { Rng } from "@pingo/engine";
import { PRIZE_NAMES, PRIZE_VALUES, type Text } from "./prizes";

// المزاد (Auction), from the design decisions: each round shows a prize card whose point value is hidden. Players bid
// with their coins; when time is up the top bid wins the card and pays. Score = total value of the cards won;
// unspent coins count for nothing. A card's value is shown to its winner, and to everyone at the end of the game.

export const MIN_PLAYERS = 2;
export interface AuctionConfig { rounds: number; coins: number; bidSeconds: number }
export const DEFAULT_CONFIG: AuctionConfig = { rounds: 6, coins: 100, bidSeconds: 20 };
export const parseConfig = (raw: unknown): AuctionConfig => {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const clamp = (v: unknown, min: number, max: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : d);
  return { rounds: clamp(r.rounds, 1, 12, 6), coins: clamp(r.coins, 20, 500, 100), bidSeconds: clamp(r.bidSeconds, 10, 60, 20) };
};

export interface Prize { name: Text; value: number }
export type Stage = "bidding" | "sold" | "done";
export interface AuctionState {
  config: AuctionConfig;
  players: { id: string; name: string }[];
  coins: Record<string, number>;
  won: Record<string, Prize[]>;
  prizes: Prize[];                       // one per round, values secret
  round: number;                         // index into prizes
  stage: Stage;
  endsAt: number;
  topBid: { playerId: string; amount: number } | null;
  bidders: string[];                     // players who have bid this round
  withdrawn: string[];                   // players sitting this round out
  last: { winnerId: string | null; amount: number } | null;
}

export type SetupResult = { ok: true; state: AuctionState } | { ok: false; error: "too_few_players" };

export function setup(players: { id: string; name: string }[], config: AuctionConfig, rng: Rng, now: number): SetupResult {
  if (players.length < MIN_PLAYERS) return { ok: false, error: "too_few_players" };
  const names = rng.shuffle(PRIZE_NAMES);
  const prizes = Array.from({ length: config.rounds }, (_, i) => ({ name: names[i % names.length], value: PRIZE_VALUES[rng.int(PRIZE_VALUES.length)] }));
  return {
    ok: true,
    state: {
      config, players,
      coins: Object.fromEntries(players.map((p) => [p.id, config.coins])),
      won: Object.fromEntries(players.map((p) => [p.id, []])),
      prizes, round: 0, stage: "bidding", endsAt: now + config.bidSeconds * 1000,
      topBid: null, bidders: [], withdrawn: [], last: null,
    },
  };
}

export const scoreOf = (s: AuctionState, id: string) => (s.won[id] ?? []).reduce((n, p) => n + p.value, 0);

export interface Ctx { now: number }

// Everyone who could still bid has withdrawn, so the round can close early.
const nobodyLeft = (s: AuctionState) =>
  s.players.every((p) => s.withdrawn.includes(p.id) || p.id === s.topBid?.playerId);

function close(s: AuctionState) {
  const prize = s.prizes[s.round];
  if (s.topBid) {
    s.coins[s.topBid.playerId] -= s.topBid.amount;
    s.won[s.topBid.playerId].push(prize);
    s.last = { winnerId: s.topBid.playerId, amount: s.topBid.amount };
  } else {
    s.last = { winnerId: null, amount: 0 };
  }
  s.stage = "sold";
}

export function act(state: AuctionState, actor: string, isHost: boolean, action: string, payload: unknown, ctx: Ctx): AuctionState | null {
  if (state.stage === "done") return null;
  const s = JSON.parse(JSON.stringify(state)) as AuctionState;
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const isPlayer = s.players.some((x) => x.id === actor);
  let ok = false;
  switch (action) {
    case "bid": { // a player raises the top bid; they must have the coins
      const amount = p.amount;
      if (s.stage !== "bidding" || !isPlayer || s.withdrawn.includes(actor) || ctx.now > s.endsAt + 500) break;
      if (typeof amount !== "number" || !Number.isInteger(amount) || amount < 1) break;
      if (amount <= (s.topBid?.amount ?? 0) || amount > s.coins[actor] || s.topBid?.playerId === actor) break;
      s.topBid = { playerId: actor, amount };
      if (!s.bidders.includes(actor)) s.bidders.push(actor);
      ok = true;
      break;
    }
    case "withdraw": // a player sits this round out
      if (s.stage !== "bidding" || !isPlayer || s.withdrawn.includes(actor) || s.topBid?.playerId === actor) break;
      s.withdrawn.push(actor);
      if (nobodyLeft(s)) close(s);
      ok = true;
      break;
    case "close": // the big screen reports the bidding time is up; the server checks the clock
      if (!isHost || s.stage !== "bidding" || ctx.now < s.endsAt - 1000) break;
      close(s);
      ok = true;
      break;
    case "next": // the host moves to the next prize card, or ends the game after the last one
      if (!isHost || s.stage !== "sold") break;
      if (s.round + 1 >= s.prizes.length) s.stage = "done";
      else {
        s.round += 1;
        s.stage = "bidding";
        s.endsAt = ctx.now + s.config.bidSeconds * 1000;
        s.topBid = null;
        s.bidders = [];
        s.withdrawn = [];
      }
      ok = true;
      break;
    case "end":
      if (!isHost) break;
      s.stage = "done";
      ok = true;
      break;
  }
  return ok ? s : null;
}

export interface AuctionHostView {
  game: "auction"; kind: "table";
  round: number;
  rounds: number;
  stage: Stage;
  endsAt: number;
  prizeName: Text | null;                          // the current card's name; its value stays hidden
  topBid: { playerId: string; name: string; amount: number } | null;
  players: { id: string; name: string; coins: number }[];
  last: { winnerName: string | null; amount: number } | null;
  final: { id: string; name: string; score: number; cards: Prize[] }[] | null;   // only at the end
  winners: string[];
}
export interface AuctionPlayerView extends Omit<AuctionHostView, "kind"> {
  kind: "player";
  me: { id: string; coins: number; withdrawn: boolean; isTop: boolean; outbid: boolean; justWon: boolean; myCards: Prize[] };
}

function base(s: AuctionState): AuctionHostView {
  const name = (id: string | null) => (id ? s.players.find((p) => p.id === id)?.name ?? "" : null);
  const done = s.stage === "done";
  const scores = s.players.map((p) => ({ id: p.id, name: p.name, score: scoreOf(s, p.id), cards: s.won[p.id] ?? [] }));
  const best = Math.max(...scores.map((x) => x.score));
  return {
    game: "auction", kind: "table",
    round: Math.min(s.round + 1, s.prizes.length),
    rounds: s.prizes.length,
    stage: s.stage,
    endsAt: s.endsAt,
    prizeName: done ? null : s.prizes[s.round].name,
    topBid: s.topBid ? { playerId: s.topBid.playerId, name: name(s.topBid.playerId) ?? "", amount: s.topBid.amount } : null,
    players: s.players.map((p) => ({ id: p.id, name: p.name, coins: s.coins[p.id] })),
    last: s.stage !== "bidding" && s.last ? { winnerName: name(s.last.winnerId), amount: s.last.amount } : null,
    final: done ? scores : null,
    winners: done ? scores.filter((x) => x.score === best).map((x) => x.id) : [],
  };
}

export function hostView(s: AuctionState): AuctionHostView { return base(s); }

export function playerView(s: AuctionState, id: string): AuctionPlayerView | AuctionHostView {
  if (!s.players.some((p) => p.id === id)) return base(s);
  const isTop = s.topBid?.playerId === id;
  return {
    ...base(s), kind: "player",
    me: {
      id, coins: s.coins[id], withdrawn: s.withdrawn.includes(id), isTop,
      outbid: s.stage === "bidding" && s.bidders.includes(id) && !isTop,
      justWon: s.stage === "sold" && s.last?.winnerId === id,
      myCards: s.won[id] ?? [],
    },
  };
}
