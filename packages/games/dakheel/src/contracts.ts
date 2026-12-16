// The wire contract for dakheel views (ARCH-038). Type-only: this file has no runtime code,
// so the wire contract in packages/shared can import it without loading the game.
import type { Name, Stage } from "./index";
import type { Word } from "./categories";

export interface DakheelHostView {
  game: "dakheel"; kind: "table";
  category: Name; playerCount: number; spyCount: number;
  firstAsker: string; endsAt: number; revealed: boolean;
  stage: Stage;
  players: { id: string; name: string; voted: boolean }[];   // who has voted, never for whom
  speaker: string;                                           // the player whose turn it is to speak
  votedCount: number;
  spies?: string[]; word?: Word;                             // only after the reveal
  accused?: string | null; winner?: "citizens" | "spies" | null;
  counts?: { name: string; votes: number }[];                // the vote count, only after the reveal
}

export interface DakheelPlayerView {
  game: "dakheel"; kind: "player";
  me: string;             // this player's id
  spy: boolean;
  word?: Word;            // never sent to the spy before the reveal
  firstAsker: string; endsAt: number; revealed: boolean;
  stage: Stage;
  players: { id: string; name: string }[];
  speaker: string;
  myVote: string | null;
  spies?: string[];
  accused?: string | null; winner?: "citizens" | "spies" | null;
}
