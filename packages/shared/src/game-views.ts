// Every game view the server can send to a client (ARCH-022). The server builds a view per socket with the game's own
// hostView or playerView, and sends it as one "game" message. These unions are the wire contract for those views.
// They are type-only imports from the game packages, so this package has no runtime dependency on them.
import type { AppHostView, AppPlayerView, MafiaHostView, MafiaNarratorView, MafiaPlayerView } from "@pingo/game-mafia/contracts";
import type { AuctionHostView, AuctionPlayerView } from "@pingo/game-auction/contracts";
import type { BQHostView, BQPlayerView } from "@pingo/game-board-quiz/contracts";
import type { CharadesHostView, CharadesPlayerView } from "@pingo/game-charades/contracts";
import type { CipherHostView, CipherPlayerView } from "@pingo/game-cipher/contracts";
import type { DakheelHostView, DakheelPlayerView } from "@pingo/game-dakheel/contracts";
import type { DrawHostView, DrawPlayerView } from "@pingo/game-drawing/contracts";
import type { FiveHostView, FivePlayerView } from "@pingo/game-five-right/contracts";
import type { FLHostView, FLPlayerView } from "@pingo/game-fill-the-list/contracts";
import type { HintHostView, HintPlayerView } from "@pingo/game-one-hint/contracts";
import type { LettersHostView, LettersPlayerView } from "@pingo/game-letters/contracts";
import type { ScaleHostView, ScalePlayerView } from "@pingo/game-scale/contracts";
import type { SHHostView, SHPlayerView } from "@pingo/game-secret-hitler/contracts";
import type { SJHostView, SJPlayerView } from "@pingo/game-seen-jeem/contracts";
import type { WAIHostView, WAIPlayerView } from "@pingo/game-who-am-i/contracts";
import type { WordChainHostView, WordChainPlayerView } from "@pingo/game-word-chain/contracts";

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
