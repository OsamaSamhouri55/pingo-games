// Each startable game's licence and whether it may be offered in a public room (ARCH-026, PLAN 9.1 and 9.3).
// Private rooms are not affected. The server refuses to start a game in a public room unless publicAllowed is true.
// Every game starts with publicAllowed false: the owner reviews the licence of each before public launch, and
// Secret Hitler must stay private (noncommercial only, PLAN 9.3).
import type { StartGameId } from "./index";

export type GameLicence = "original" | "licensed-noncommercial" | "review-needed";

export const GAME_MANIFEST: Record<StartGameId, { licence: GameLicence; publicAllowed: boolean }> = {
  mafia: { licence: "review-needed", publicAllowed: false },
  dakheel: { licence: "review-needed", publicAllowed: false },
  seenJeem: { licence: "review-needed", publicAllowed: false },
  fillList: { licence: "review-needed", publicAllowed: false },
  secretHitler: { licence: "licensed-noncommercial", publicAllowed: false },
  boardQuiz: { licence: "review-needed", publicAllowed: false },
  charades: { licence: "review-needed", publicAllowed: false },
  whoAmI: { licence: "review-needed", publicAllowed: false },
  drawing: { licence: "review-needed", publicAllowed: false },
  wordChain: { licence: "review-needed", publicAllowed: false },
  fiveRight: { licence: "review-needed", publicAllowed: false },
  letters: { licence: "review-needed", publicAllowed: false },
  scale: { licence: "review-needed", publicAllowed: false },
  oneHint: { licence: "review-needed", publicAllowed: false },
  auction: { licence: "review-needed", publicAllowed: false },
  cipher: { licence: "review-needed", publicAllowed: false },
};
