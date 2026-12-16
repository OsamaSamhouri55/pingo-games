// The wire contract for five-right views (ARCH-038). Type-only: this file has no runtime code,
// so the wire contract in packages/shared can import it without loading the game.

export interface FiveHostView {
  game: "fiveRight"; kind: "table";
  teams: { id: string; name: string; members: string[]; colour: number; score: number }[];
  players: { id: string; name: string }[];
  prompt: { ar: string; en: string; total: number; shown: { index: number; text: string }[] } | null;
  promptNumber: number;
  promptsTotal: number;
  endsAt: number;
  done: boolean;
  winners: string[];
  target: number;                       // correct answers that close a prompt
  hintAt: number;                       // when half the time has passed (0 = no hint)
  hint: string | null;                  // the first letter of an answer not yet found, once the hint is open
}
export interface FivePlayerView extends Omit<FiveHostView, "kind"> { kind: "player"; me: { id: string; teamId: string | null } }
