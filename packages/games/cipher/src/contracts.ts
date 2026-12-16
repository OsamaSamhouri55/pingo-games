// The wire contract for cipher views (ARCH-038). Type-only: this file has no runtime code,
// so the wire contract in packages/shared can import it without loading the game.
import type { ClueError, Key, Team } from "./index";

export interface CipherTeamView { members: { id: string; name: string }[]; spymaster: string; left: number; total: number }
export interface CipherHostView {
  game: "cipher"; kind: "table";
  words: string[];
  wordsEn: string[];
  revealed: (Key | null)[];          // a word's colour, only once it is revealed
  teams: [CipherTeamView, CipherTeamView];
  turn: Team;
  stage: "clue" | "guess";
  clue: { word: string; n: number } | null;
  guessesLeft: number;               // SIZE = no limit
  endsAt: number;
  clues: { team: Team; word: string; n: number }[];
  lastGuess: { cell: number; team: Team } | null;
  winner: Team | null;
  winReason: "words" | "assassin" | null;
  done: boolean;
  key: Key[] | null;                 // the full key: only at the end of the game
}
export interface CipherPlayerView extends Omit<CipherHostView, "kind"> {
  kind: "player";
  me: { id: string; team: Team | null; spymaster: boolean; canClue: boolean; canGuess: boolean };
  rejected: ClueError | null;        // my last clue was refused (spymaster on turn only)
}
