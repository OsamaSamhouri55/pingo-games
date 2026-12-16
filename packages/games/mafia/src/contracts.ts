// The wire contract for mafia views (ARCH-038). Type-only: this file has no runtime code,
// so the wire contract in packages/shared can import it without loading the game.
import type { PublicPlayer } from "./index";
import type { MafiaRole } from "./roles";
export type { AppHostView, AppPlayerView } from "./auto";

export interface MafiaHostView {
  game: "mafia"; kind: "table";
  phase: "night" | "day"; round: number; ended: boolean;
  narratorName: string;
  players: PublicPlayer[];           // roles only after the game ends
  winner: "citizens" | "mafia" | null; // only after the game ends
}

export interface MafiaPlayerView {
  game: "mafia"; kind: "player";
  phase: "night" | "day"; round: number; ended: boolean;
  narratorName: string;
  role: MafiaRole;
  alive: boolean;
  teammates: { name: string; role: MafiaRole }[]; // Mafia team only
  players: PublicPlayer[];
}

export interface MafiaNarratorView {
  game: "mafia"; kind: "narrator";
  phase: "night" | "day"; round: number; ended: boolean;
  players: (PublicPlayer & { role: MafiaRole })[];
  winner: "citizens" | "mafia" | null;
}
