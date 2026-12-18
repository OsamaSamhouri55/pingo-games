// The wire contract for board-quiz views (ARCH-038). Type-only: this file has no runtime code,
// so the wire contract in packages/shared can import it without loading the game.
import type { Text } from "@pingo/content/seen-jeem/kit";
import type { BQPublicQuestion, Current, Lifelines } from "./index";

export interface BQHostView {
  game: "boardQuiz"; kind: "table";
  lifelines: Record<string, Lifelines>;   // per team: which lifelines are used
  armedDouble: boolean;                   // ×2 is armed: the next cell picked is doubled
  teams: { id: string; name: string; members: string[]; colour: number; score: number }[];
  players: { id: string; name: string }[];
  categories: { id: string; ar: string; en: string }[];
  cells: { value: number; used: boolean }[][];
  turn: string;
  current: {
    question: BQPublicQuestion; value: number; cell: [number, number]; stage: Current["stage"];
    answering: Current["answering"]; winner: string | null; answer: Text | null; double: boolean; called: boolean; endsAt: number;
  } | null;
  done: boolean;
  winners: string[];
}
export interface BQPlayerView extends Omit<BQHostView, "kind"> {
  kind: "player";
  me: { id: string; teamId: string | null };
  canPick: boolean;
}
