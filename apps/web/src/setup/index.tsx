// The setup form for each game (ARCH-009). Keyed by GameId, so a game with no form is a compile error.
import { lazy, Suspense, type ComponentType } from "react";
import type { GameId } from "../lib/games-catalog";
import type { SetupProps } from "./shared";
import { LettersSetup } from "./LettersSetup";
import { CipherSetup } from "./CipherSetup";
import { AuctionSetup } from "./AuctionSetup";
import { OneHintSetup } from "./OneHintSetup";
import { ScaleSetup } from "./ScaleSetup";
import { FiveRightSetup } from "./FiveRightSetup";
import { WordChainSetup } from "./WordChainSetup";
import { DrawingSetup } from "./DrawingSetup";
import { WhoAmISetup } from "./WhoAmISetup";
import { CharadesSetup } from "./CharadesSetup";
import { BoardQuizSetup } from "./BoardQuizSetup";
import { SecretHitlerSetup } from "./SecretHitlerSetup";
import { FillListSetup } from "./FillListSetup";
import { SeenJeemSetup } from "./SeenJeemSetup";
import { DakheelSetup } from "./DakheelSetup";

// ARCH-037: the Mafia form (and its auto-setup code) loads only when a host opens it.
const MafiaSetup = lazy(() => import("./MafiaSetup").then((m) => ({ default: m.MafiaSetup })));

export const SETUP_FOR: Record<GameId, ComponentType<SetupProps>> = {
  letters: LettersSetup,
  cipher: CipherSetup,
  auction: AuctionSetup,
  oneHint: OneHintSetup,
  scale: ScaleSetup,
  fiveRight: FiveRightSetup,
  wordChain: WordChainSetup,
  drawing: DrawingSetup,
  whoAmI: WhoAmISetup,
  charades: CharadesSetup,
  boardQuiz: BoardQuizSetup,
  secretHitler: SecretHitlerSetup,
  fillList: FillListSetup,
  seenJeem: SeenJeemSetup,
  mafia: MafiaSetup,
  dakheel: DakheelSetup,
};

export function SetupFor({ game, ...props }: SetupProps & { game: GameId }) {
  const Form = SETUP_FOR[game];
  return <Suspense fallback={null}><Form {...props} /></Suspense>;
}
