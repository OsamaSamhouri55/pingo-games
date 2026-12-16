// The wire contract for word-chain views (ARCH-038). Type-only: this file has no runtime code,
// so the wire contract in packages/shared can import it without loading the game.

export interface WordChainHostView {
  game: "wordChain"; kind: "table";
  players: { id: string; name: string; lives: number; playing: boolean; current: boolean }[];
  lastLetter: string | null;
  history: { name: string; text: string; ok: boolean }[];
  endsAt: number;
  turnSeconds: number;
  done: boolean;
  winner: string | null;
}
export interface WordChainPlayerView extends Omit<WordChainHostView, "kind"> {
  kind: "player";
  me: { id: string; lives: number; isMyTurn: boolean };
}
