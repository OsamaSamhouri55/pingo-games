// The wire contract for secret-hitler views (ARCH-038). Type-only: this file has no runtime code,
// so the wire contract in packages/shared can import it without loading the game.
import type { Party, Phase, Policy, Power, Role, SHConfig, SHPublicPlayer, SHState } from "./index";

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
