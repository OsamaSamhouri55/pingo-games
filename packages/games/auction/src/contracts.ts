// The wire contract for auction views (ARCH-038). Type-only: this file has no runtime code,
// so the wire contract in packages/shared can import it without loading the game.
import type { Prize, Stage } from "./index";
import type { Text } from "./prizes";

export interface AuctionHostView {
  game: "auction"; kind: "table";
  round: number;
  rounds: number;
  stage: Stage;
  endsAt: number;
  prizeName: Text | null;                          // the current card's name; its value stays hidden
  topBid: { playerId: string; name: string; amount: number } | null;
  players: { id: string; name: string; coins: number }[];
  last: { winnerName: string | null; amount: number } | null;
  final: { id: string; name: string; score: number; cards: Prize[] }[] | null;   // only at the end
  winners: string[];
}
export interface AuctionPlayerView extends Omit<AuctionHostView, "kind"> {
  kind: "player";
  me: { id: string; coins: number; withdrawn: boolean; isTop: boolean; outbid: boolean; justWon: boolean; myCards: Prize[] };
}
