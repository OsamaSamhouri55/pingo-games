// The wire contract for fill-the-list views (ARCH-038). Type-only: this file has no runtime code,
// so the wire contract in packages/shared can import it without loading the game.
import type { FLConfig, FLSlot, FLState, Guess } from "./index";
import type { Text } from "./lists";

export interface FLHostView {
  game: "fillList"; kind: "table";
  mode: FLConfig["mode"];
  solo: boolean;
  stage: FLState["stage"];
  title: Text;
  index: number;
  total: number;
  slots: (FLSlot | null)[];
  teams: { id: string; members: string[]; colour: number; score: number; strikes: number; out: boolean }[];
  players: { id: string; name: string }[];
  turn: string | null;
  endsAt: number;
  log: (Guess & { i: number })[];
  bonusTo: string | null;
  winners: string[];
}

export interface FLPlayerView extends Omit<FLHostView, "kind"> {
  kind: "player";
  me: { id: string; teamId: string };
  canGuess: boolean;
  lastGuess: Guess | null;
}
