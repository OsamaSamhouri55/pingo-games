// The wire contract for seen-jeem views (ARCH-038). Type-only: this file has no runtime code,
// so the wire contract in packages/shared can import it without loading the game.
import type { Answer, Current, FinalState, PublicQuestion, Round } from "./index";
import type { SJCategoryId } from "@pingo/content/seen-jeem/categories";

export interface SJHostView {
  game: "seenJeem"; kind: "table";
  round: Round;
  lifelines: Record<string, { run: boolean; call: boolean; double: boolean }>;   // per team: which are used
  armedDouble: boolean;                   // ×2 is armed: the next cell picked is doubled
  solo: boolean;
  teams: { id: string; members: string[]; colour: number; score: number }[];
  players: { id: string; name: string }[];
  judgeId: string | null;
  quick: { index: number; total: number } | null;
  board: { categories: SJCategoryId[]; cells: { value: number; used: boolean; double: boolean }[][]; turn: string } | null;
  current: {
    question: PublicQuestion; value: number; double: boolean;
    stage: Current["stage"]; answering: Current["answering"]; locked: string[]; endsAt: number;
    winner: string | null; cell: [number, number] | null;
    answer: Answer | null;
  } | null;
  final: {
    stage: FinalState["stage"]; category: SJCategoryId;
    question: PublicQuestion | null;
    wagered: string[];
    results: { teamId: string; wager: number; correct: boolean | null }[] | null;
    answer: Answer | null;
  } | null;
  winners: string[];
}

export interface SJPlayerView extends Omit<SJHostView, "kind"> {
  kind: "player";
  me: { id: string; teamId: string | null; judge: boolean };
  canBuzz: boolean;
  judgeAnswer: Answer | null;
  myWager: number | null;
  maxWager: number;
}
