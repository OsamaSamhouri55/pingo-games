// The wire contract for who-am-i views (ARCH-038). Type-only: this file has no runtime code,
// so the wire contract in packages/shared can import it without loading the game.
import type { AskMode } from "./index";
import type { Card } from "./cards";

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
