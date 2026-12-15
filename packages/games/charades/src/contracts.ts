// The wire contract for charades views (ARCH-038). Type-only: this file has no runtime code,
// so the wire contract in packages/shared can import it without loading the game.
import type { Word } from "@pingo/content/charades/words";
import type { GuessMode } from "./index";

export interface CharadesHostView {
  game: "charades"; kind: "table";
  teams: { id: string; name: string; members: string[]; colour: number; score: number }[];
  players: { id: string; name: string }[];
  turn: string;
  actor: string | null;         // the acting player's name (the word is never shown)
  endsAt: number;
  turnsLeft: number;
  done: boolean;
  winners: string[];
  guessMode: GuessMode;
  guesses: { name: string; text: string; correct: boolean }[];   // typed guesses this turn (never the word otherwise)
  lastGot: { word: Word; by: string } | null;                    // shown after a typed guess is right
  hintAt: number;                                                // when half the time has passed (0 = no hint)
  hint: string | null;                                           // the hint, once it is open: the word's first letter
}
export interface CharadesPlayerView extends Omit<CharadesHostView, "kind" | "hint"> {
  kind: "player";
  hint: string | null;          // the team's guessers see the hint once it is open
  me: { id: string; teamId: string | null };
  word: Word | null;            // only the acting player sees the word
  canGuess: boolean;
}
