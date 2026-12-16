// The wire contract for scale views (ARCH-038). Type-only: this file has no runtime code,
// so the wire contract in packages/shared can import it without loading the game.
import type { Stage } from "./index";
import type { Spectrum } from "./spectra";

export interface ScaleHostView {
  game: "scale"; kind: "table";
  teams: { id: string; name: string; members: string[]; colour: number; score: number }[];
  players: { id: string; name: string }[];
  round: number;
  rounds: number;
  stage: Stage;
  giverName: string;
  spectrum: Spectrum | null;
  submitted: string[];                  // team ids that have placed a marker (positions stay hidden)
  reveal: { target: number; marks: { teamId: string; position: number; points: number }[] } | null;
  done: boolean;
  winners: string[];
  endsAt: number;                       // the markers' time runs out at (0 = no timer)
  hintAt: number;                       // when a third of the time has passed (0 = no hint)
  hint: "left" | "middle" | "right" | null;   // the third the target is in, once the hint is open
}
export interface ScalePlayerView extends Omit<ScaleHostView, "kind"> {
  kind: "player";
  me: { id: string; teamId: string | null; isGiver: boolean; myGuess: number | null; target: number | null };
}
