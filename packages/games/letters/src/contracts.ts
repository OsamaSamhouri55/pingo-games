// The wire contract for letters views (ARCH-038). Type-only: this file has no runtime code,
// so the wire contract in packages/shared can import it without loading the game.
import type { Board } from "./index";

export interface LettersHostView {
  game: "letters"; kind: "table";
  board: Board;
  players: { id: string; name: string; score: number; tiles: number; turn: boolean }[];
  bagLeft: number;
  endsAt: number;
  turnSeconds: number;
  dictionary: boolean;
  lastMoves: { name: string; playerId: string; words: string[]; points: number; bingo: boolean }[];
  lastCells: [number, number][];       // the squares filled by the last play, to highlight them
  tilePoints: Record<string, number>;  // what each letter is worth (public)
  moveCount: number;
  done: boolean;
  winners: string[];
}
export interface LettersPlayerView extends Omit<LettersHostView, "kind"> {
  kind: "player";
  me: { id: string; rack: string[]; isMyTurn: boolean; rejected: string[] | null; canExchange: boolean };
}
