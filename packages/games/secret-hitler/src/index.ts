import type { Rng } from "@pingo/engine";

// Secret Hitler (PLAN 5.5), the official rules. Liberals and Fascists only.


export type Role = "liberal" | "fascist" | "hitler";
export type Party = "liberal" | "fascist";
export type Policy = "L" | "F";
export type Power = "peek" | "investigate" | "special" | "execute";
export type Phase = "nominate" | "vote" | "president" | "chancellor" | "veto" | "power" | "ended";

// Classic names only (owner decision). The veto power can be switched off (design: setups, Secret Hitler).
export interface SHConfig { theme: "classic"; veto?: boolean } // veto missing = on (older saved games)
export const DEFAULT_CONFIG: SHConfig = { theme: "classic", veto: true };
export const parseConfig = (raw: unknown): SHConfig => {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return { theme: "classic", veto: typeof r.veto === "boolean" ? r.veto : true };
};

export const MIN_PLAYERS = 5;
export const MAX_PLAYERS = 10;

// Liberals / Fascists (+ Hitler) by player count.
const ROLE_COUNTS: Record<number, [number, number]> = { 5: [3, 1], 6: [4, 1], 7: [4, 2], 8: [5, 2], 9: [5, 3], 10: [6, 3] };

// Presidential power for the n-th Fascist policy (1-based), by the board for the starting player count.
export function powerFor(playerCount: number, fascistPolicies: number): Power | null {
  const board: (Power | null)[] =
    playerCount <= 6 ? [null, null, "peek", "execute", "execute"]
    : playerCount <= 8 ? [null, "investigate", "special", "execute", "execute"]
    : ["investigate", "investigate", "special", "execute", "execute"];
  return board[fascistPolicies - 1] ?? null;
}

export const partyOf = (role: Role): Party => (role === "liberal" ? "liberal" : "fascist");

export interface SHState {
  config: SHConfig;
  players: { id: string; name: string }[]; // seat order
  startCount: number;
  roles: Record<string, Role>;
  alive: Record<string, boolean>;
  deck: Policy[];
  discard: Policy[];
  liberal: number;
  fascist: number;
  tracker: number;
  presidentIdx: number;
  resumeIdx: number | null;               // after a special election, rotation continues from here
  lastElected: { president: string | null; chancellor: string | null };
  phase: Phase;
  president: string;
  chancellor: string | null;
  votes: Record<string, boolean>;
  lastVote: { president: string; chancellor: string; votes: Record<string, boolean>; passed: boolean } | null;
  hand: Policy[];
  vetoRequested: boolean;
  power: Power | null;
  investigated: string[];
  investigations: Record<string, { target: string; party: Party }[]>;
  lastEnacted: { policy: Policy; chaos: boolean } | null;
  executed: string[];
  winner: { party: Party; reason: "policies" | "hitler_executed" | "hitler_elected" } | null;
}

export type SetupResult = { ok: true; state: SHState } | { ok: false; error: "too_few_players" | "too_many_players" };

export function setup(players: { id: string; name: string }[], config: SHConfig, rng: Rng): SetupResult {
  if (players.length < MIN_PLAYERS) return { ok: false, error: "too_few_players" };
  if (players.length > MAX_PLAYERS) return { ok: false, error: "too_many_players" };
  const [liberals, fascists] = ROLE_COUNTS[players.length];
  const deal = rng.shuffle<Role>([...Array(liberals).fill("liberal"), ...Array(fascists).fill("fascist"), "hitler"]);
  const roles = Object.fromEntries(players.map((p, i) => [p.id, deal[i]]));
  const deck = rng.shuffle<Policy>([...Array(6).fill("L"), ...Array(11).fill("F")]);
  const presidentIdx = rng.int(players.length);
  return {
    ok: true,
    state: {
      config, players, startCount: players.length, roles,
      alive: Object.fromEntries(players.map((p) => [p.id, true])),
      deck, discard: [], liberal: 0, fascist: 0, tracker: 0,
      presidentIdx, resumeIdx: null,
      lastElected: { president: null, chancellor: null },
      phase: "nominate", president: players[presidentIdx].id, chancellor: null,
      votes: {}, lastVote: null, hand: [], vetoRequested: false, power: null,
      investigated: [], investigations: {}, lastEnacted: null, executed: [], winner: null,
    },
  };
}

const living = (s: SHState) => s.players.filter((p) => s.alive[p.id]).map((p) => p.id);

// Term limits: the last elected Chancellor (and President, unless only 5 players are alive) can't be nominated.
export function eligibleChancellors(s: SHState): string[] {
  const alive = living(s);
  return alive.filter((id) => id !== s.president && id !== s.lastElected.chancellor && (alive.length <= 5 || id !== s.lastElected.president));
}

function reshuffleIfLow(s: SHState, rng: Rng) {
  if (s.deck.length < 3) {
    s.deck = rng.shuffle([...s.deck, ...s.discard]);
    s.discard = [];
  }
}

function nextPresident(s: SHState) {
  const from = s.resumeIdx ?? s.presidentIdx;
  s.resumeIdx = null;
  const n = s.players.length;
  for (let step = 1; step <= n; step++) {
    const i = (from + step) % n;
    if (s.alive[s.players[i].id]) { s.presidentIdx = i; break; }
  }
  s.president = s.players[s.presidentIdx].id;
  s.chancellor = null;
  s.votes = {};
  s.hand = [];
  s.vetoRequested = false;
  s.power = null;
  s.phase = "nominate";
}

function win(s: SHState, party: Party, reason: NonNullable<SHState["winner"]>["reason"]) {
  s.winner = { party, reason };
  s.phase = "ended";
}

function enact(s: SHState, policy: Policy, chaos: boolean, rng: Rng) {
  if (policy === "L") s.liberal += 1; else s.fascist += 1;
  s.lastEnacted = { policy, chaos };
  s.tracker = 0;
  s.hand = [];
  if (s.liberal >= 5) return win(s, "liberal", "policies");
  if (s.fascist >= 6) return win(s, "fascist", "policies");
  reshuffleIfLow(s, rng);
  const power = policy === "F" && !chaos ? powerFor(s.startCount, s.fascist) : null;
  if (power) {
    s.power = power;
    s.phase = "power";
    return;
  }
  nextPresident(s);
}

// Three failed governments in a row: the top policy is enacted, its power ignored, term limits forgotten.
function failGovernment(s: SHState, rng: Rng) {
  s.tracker += 1;
  if (s.tracker >= 3) {
    reshuffleIfLow(s, rng);
    const top = s.deck.shift()!;
    s.lastElected = { president: null, chancellor: null };
    enact(s, top, true, rng);
    if (s.phase === "ended" || s.phase === "power") return;
    return;
  }
  nextPresident(s);
}

export interface Ctx { rng: Rng }

export function act(state: SHState, actor: string, isHost: boolean, action: string, payload: unknown, ctx: Ctx): SHState | null {
  if (state.phase === "ended") return null;
  const s = JSON.parse(JSON.stringify(state)) as SHState;
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const target = typeof p.target === "string" ? p.target : "";
  const index = typeof p.index === "number" && Number.isInteger(p.index) ? p.index : -1;
  let ok = false;

  switch (action) {
    case "nominate":
      if (s.phase !== "nominate" || actor !== s.president || !eligibleChancellors(s).includes(target)) break;
      s.chancellor = target;
      s.votes = {};
      s.phase = "vote";
      ok = true;
      break;

    case "vote": {
      if (s.phase !== "vote" || !s.alive[actor] || actor in s.votes || typeof p.ja !== "boolean") break;
      s.votes[actor] = p.ja;
      ok = true;
      const alive = living(s);
      if (!alive.every((id) => id in s.votes)) break;
      const ja = alive.filter((id) => s.votes[id]).length;
      const passed = ja * 2 > alive.length; // a tie fails
      s.lastVote = { president: s.president, chancellor: s.chancellor!, votes: { ...s.votes }, passed };
      if (!passed) { failGovernment(s, ctx.rng); break; }
      if (s.fascist >= 3 && s.roles[s.chancellor!] === "hitler") { win(s, "fascist", "hitler_elected"); break; }
      s.lastElected = { president: s.president, chancellor: s.chancellor };
      reshuffleIfLow(s, ctx.rng);
      s.hand = s.deck.splice(0, 3);
      s.phase = "president";
      break;
    }

    case "discard": // the President discards one of three, in secret
      if (s.phase !== "president" || actor !== s.president || index < 0 || index >= s.hand.length) break;
      s.discard.push(...s.hand.splice(index, 1));
      s.phase = "chancellor";
      ok = true;
      break;

    case "enact": // the Chancellor enacts one of two, discarding the other
      if (s.phase !== "chancellor" || actor !== s.chancellor || index < 0 || index >= s.hand.length) break;
      {
        const [policy] = s.hand.splice(index, 1);
        s.discard.push(...s.hand);
        s.hand = [];
        enact(s, policy, false, ctx.rng);
      }
      ok = true;
      break;

    case "veto": // unlocked after five Fascist policies
      if (s.phase !== "chancellor" || actor !== s.chancellor || s.config.veto === false || s.fascist < 5 || s.vetoRequested) break;
      s.vetoRequested = true;
      s.phase = "veto";
      ok = true;
      break;

    case "vetoAnswer":
      if (s.phase !== "veto" || actor !== s.president || typeof p.accept !== "boolean") break;
      if (p.accept) {
        s.discard.push(...s.hand);
        s.hand = [];
        reshuffleIfLow(s, ctx.rng);
        failGovernment(s, ctx.rng);
      } else {
        s.phase = "chancellor"; // the Chancellor must now enact a policy
      }
      ok = true;
      break;

    case "peekDone":
      if (s.phase !== "power" || s.power !== "peek" || actor !== s.president) break;
      nextPresident(s);
      ok = true;
      break;

    case "investigate":
      if (s.phase !== "power" || s.power !== "investigate" || actor !== s.president) break;
      if (!s.alive[target] || target === actor || s.investigated.includes(target)) break;
      s.investigated.push(target);
      (s.investigations[actor] ??= []).push({ target, party: partyOf(s.roles[target]) });
      nextPresident(s);
      ok = true;
      break;

    case "special":
      if (s.phase !== "power" || s.power !== "special" || actor !== s.president || !s.alive[target] || target === actor) break;
      s.resumeIdx = s.presidentIdx;
      s.presidentIdx = s.players.findIndex((x) => x.id === target);
      s.president = target;
      s.chancellor = null;
      s.votes = {};
      s.hand = [];
      s.vetoRequested = false;
      s.power = null;
      s.phase = "nominate";
      ok = true;
      break;

    case "execute":
      if (s.phase !== "power" || s.power !== "execute" || actor !== s.president || !s.alive[target] || target === actor) break;
      s.alive[target] = false;
      s.executed.push(target);
      if (s.roles[target] === "hitler") win(s, "liberal", "hitler_executed");
      else nextPresident(s);
      ok = true;
      break;

    case "end": // the host stops the game: roles are shown
      if (!isHost) break;
      s.phase = "ended";
      ok = true;
      break;
  }
  return ok ? s : null;
}

// ---------------------------------------------------------------- views
// Roles, hands, discards, peeks and investigation results only reach the phone allowed to see them.

export interface SHPublicPlayer { id: string; name: string; alive: boolean; role?: Role }

export interface SHHostView {
  game: "secretHitler"; kind: "table";
  theme: SHConfig["theme"];
  phase: Phase;
  players: SHPublicPlayer[];
  startCount: number;
  liberal: number;
  fascist: number;
  tracker: number;
  deckCount: number;
  discardCount: number;
  powers: (Power | null)[];        // the Fascist track for this player count
  president: string;
  chancellor: string | null;
  termLimited: string[];
  voted: string[];                 // who has voted (not how) during a vote
  lastVote: SHState["lastVote"];
  power: Power | null;
  vetoUnlocked: boolean;
  vetoRequested: boolean;
  lastEnacted: SHState["lastEnacted"];
  executed: string[];
  winner: SHState["winner"];
}

export interface SHPlayerView extends Omit<SHHostView, "kind"> {
  kind: "player";
  me: { id: string; role: Role; party: Party; alive: boolean };
  knows: { id: string; role: Role }[];       // fascists see their team + Hitler; Hitler sees fascists only with 5–6 players
  hand: Policy[] | null;                     // President (3) or Chancellor (2) during their step
  peek: Policy[] | null;                     // President during a policy peek
  investigations: { target: string; party: Party }[];
  eligible: string[];                        // whom I may pick right now
  myVote: boolean | null;
}

export function hostView(s: SHState): SHHostView {
  const ended = s.phase === "ended";
  const alive = living(s);
  return {
    game: "secretHitler", kind: "table",
    theme: s.config.theme,
    phase: s.phase,
    players: s.players.map((p) => ({ id: p.id, name: p.name, alive: !!s.alive[p.id], ...(ended ? { role: s.roles[p.id] } : {}) })),
    startCount: s.startCount,
    liberal: s.liberal, fascist: s.fascist, tracker: s.tracker,
    deckCount: s.deck.length, discardCount: s.discard.length,
    powers: [1, 2, 3, 4, 5].map((n) => powerFor(s.startCount, n)),
    president: s.president,
    chancellor: s.chancellor,
    termLimited: [s.lastElected.chancellor, alive.length > 5 ? s.lastElected.president : null].filter((x): x is string => !!x),
    voted: s.phase === "vote" ? Object.keys(s.votes) : [],
    lastVote: s.lastVote,
    power: s.phase === "power" ? s.power : null,
    vetoUnlocked: s.config.veto !== false && s.fascist >= 5,
    vetoRequested: s.vetoRequested,
    lastEnacted: s.lastEnacted,
    executed: s.executed,
    winner: s.winner,
  };
}

export function playerView(s: SHState, id: string): SHPlayerView | SHHostView {
  const base = hostView(s);
  const role = s.roles[id];
  if (!role) return base;
  let knows: SHPlayerView["knows"] = [];
  if (role === "fascist") knows = s.players.filter((p) => p.id !== id && s.roles[p.id] !== "liberal").map((p) => ({ id: p.id, role: s.roles[p.id] }));
  if (role === "hitler" && s.startCount <= 6) knows = s.players.filter((p) => s.roles[p.id] === "fascist").map((p) => ({ id: p.id, role: "fascist" as Role }));

  let hand: Policy[] | null = null;
  if (s.phase === "president" && id === s.president) hand = s.hand;
  if ((s.phase === "chancellor" || s.phase === "veto") && id === s.chancellor) hand = s.hand;

  let eligible: string[] = [];
  const alive = living(s);
  if (s.phase === "nominate" && id === s.president) eligible = eligibleChancellors(s);
  if (s.phase === "power" && id === s.president) {
    if (s.power === "investigate") eligible = alive.filter((x) => x !== id && !s.investigated.includes(x));
    if (s.power === "special" || s.power === "execute") eligible = alive.filter((x) => x !== id);
  }

  return {
    ...base,
    kind: "player",
    me: { id, role, party: partyOf(role), alive: !!s.alive[id] },
    knows,
    hand,
    peek: s.phase === "power" && s.power === "peek" && id === s.president ? s.deck.slice(0, 3) : null,
    investigations: s.investigations[id] ?? [],
    eligible,
    myVote: s.phase === "vote" && id in s.votes ? s.votes[id] : null,
  };
}
