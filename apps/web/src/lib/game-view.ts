// Every game view the server can send to a client (ARCH-022). The server builds a view per socket with the game's own
// hostView or playerView; the client receives it as one message. The union is the client's contract for those views.
// It lives in the web app, not in shared, so shared does not depend on the game packages.
import type { AppHostView, AppPlayerView, MafiaHostView, MafiaNarratorView, MafiaPlayerView } from "@pingo/game-mafia";
import type { AuctionHostView, AuctionPlayerView } from "@pingo/game-auction";
import type { BQHostView, BQPlayerView } from "@pingo/game-board-quiz";
import type { CharadesHostView, CharadesPlayerView } from "@pingo/game-charades";
import type { CipherHostView, CipherPlayerView } from "@pingo/game-cipher";
import type { DakheelHostView, DakheelPlayerView } from "@pingo/game-dakheel";
import type { DrawHostView, DrawPlayerView } from "@pingo/game-drawing";
import type { FiveHostView, FivePlayerView } from "@pingo/game-five-right";
import type { FLHostView, FLPlayerView } from "@pingo/game-fill-the-list";
import type { HintHostView, HintPlayerView } from "@pingo/game-one-hint";
import type { LettersHostView, LettersPlayerView } from "@pingo/game-letters";
import type { ScaleHostView, ScalePlayerView } from "@pingo/game-scale";
import type { SHHostView, SHPlayerView } from "@pingo/game-secret-hitler";
import type { SJHostView, SJPlayerView } from "@pingo/game-seen-jeem";
import type { WAIHostView, WAIPlayerView } from "@pingo/game-who-am-i";
import type { WordChainHostView, WordChainPlayerView } from "@pingo/game-word-chain";

export type GameView =
  | AppHostView | AppPlayerView | MafiaHostView | MafiaNarratorView | MafiaPlayerView
  | AuctionHostView | AuctionPlayerView | BQHostView | BQPlayerView | CharadesHostView | CharadesPlayerView
  | CipherHostView | CipherPlayerView | DakheelHostView | DakheelPlayerView | DrawHostView | DrawPlayerView
  | FiveHostView | FivePlayerView | FLHostView | FLPlayerView | HintHostView | HintPlayerView
  | LettersHostView | LettersPlayerView | ScaleHostView | ScalePlayerView | SHHostView | SHPlayerView
  | SJHostView | SJPlayerView | WAIHostView | WAIPlayerView | WordChainHostView | WordChainPlayerView;

// The views a TV (host screen) receives: the game's host view only.
export type HostGameView =
  | AppHostView | MafiaHostView | AuctionHostView | BQHostView | CharadesHostView | CipherHostView | DakheelHostView | DrawHostView
  | FiveHostView | FLHostView | HintHostView | LettersHostView | ScaleHostView | SHHostView | SJHostView | WAIHostView | WordChainHostView;

// The one place a server message becomes a client view. The server builds it from the game's own view functions.
export const asGameView = (view: unknown): GameView | null => (view ?? null) as GameView | null;

export const asHostGameView = (view: unknown): HostGameView | null => (view ?? null) as HostGameView | null;
