// The wire contract for one-hint views (ARCH-038). Type-only: this file has no runtime code,
// so the wire contract in packages/shared can import it without loading the game.
import type { HintTeam, Stage } from "./index";
import type { Word } from "./words";

export interface HintHostView {
  game: "oneHint"; kind: "table";
  players: { id: string; name: string }[];
  round: number;
  rounds: number;
  stage: Stage;
  guesserName: string;
  cluesIn: string[];                 // player ids, once per clue given (their words stay hidden)
  givers: number;                    // how many clues are expected this round (players but the guesser, times the hints)
  endsAt: number;                    // when the guess time runs out (0 = not guessing)
  teams: HintTeam[];                 // two-team games: the teams and their scores (empty otherwise)
  shown: string[];                   // clues after the reveal
  guess: string | null;
  word: Word | null;                 // shown on the TV only once the round is judged
  score: number;
  done: boolean;
}
export interface HintPlayerView extends Omit<HintHostView, "kind" | "word"> {
  kind: "player";
  word: Word | null;                 // only the givers see the word; the guesser never does
  me: { id: string; isGuesser: boolean; myClue: string | null; myClues: string[]; cluesLeft: number };
}
