// The wire contract for drawing views (ARCH-038). Type-only: this file has no runtime code,
// so the wire contract in packages/shared can import it without loading the game.
import type { Word } from "@pingo/content/charades/words";
import type { Stroke } from "./index";

export interface DrawHostView {
  game: "drawing"; kind: "table";
  players: { id: string; name: string; score: number; drawing: boolean }[];
  drawerName: string;
  strokes: Stroke[];
  guesses: { name: string; text: string; correct: boolean }[];
  endsAt: number;
  turnsLeft: number;
  done: boolean;
  winners: string[];
  hintAt: number;                       // when half the time has passed (0 = no hint this turn)
  hint: string | null;                  // the first letter of the word, once the hint is open
}
export interface DrawPlayerView extends Omit<DrawHostView, "kind"> {
  kind: "player";
  me: { id: string; isDrawer: boolean };
  word: Word | null;     // only the drawer sees it
}
