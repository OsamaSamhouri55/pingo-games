// The game screens' strings, kept by game (ARCH-009). Each game has its own file; the shared game words are in game-shared.ts.
// Keys are unique across the parts; a test checks it.
import { MAFIA_STRINGS } from "./game-mafia";
import { SECRET_HITLER_STRINGS } from "./game-secret-hitler";
import { CIPHER_STRINGS } from "./game-cipher";
import { LETTERS_STRINGS } from "./game-letters";
import { WHO_AM_I_STRINGS } from "./game-who-am-i";
import { SCALE_STRINGS } from "./game-scale";
import { AUCTION_STRINGS } from "./game-auction";
import { DRAWING_STRINGS } from "./game-drawing";
import { DAKHEEL_STRINGS } from "./game-dakheel";
import { ONE_HINT_STRINGS } from "./game-one-hint";
import { WORD_CHAIN_STRINGS } from "./game-word-chain";
import { FILL_THE_LIST_STRINGS } from "./game-fill-the-list";
import { CHARADES_STRINGS } from "./game-charades";
import { FIVE_RIGHT_STRINGS } from "./game-five-right";
import { BOARD_QUIZ_STRINGS } from "./game-board-quiz";
import { GAME_SHARED_STRINGS } from "./game-shared";

// Every part, by name, for the key-overlap test.
export const GAME_PARTS = {
  "mafia": MAFIA_STRINGS,
  "secret-hitler": SECRET_HITLER_STRINGS,
  "cipher": CIPHER_STRINGS,
  "letters": LETTERS_STRINGS,
  "who-am-i": WHO_AM_I_STRINGS,
  "scale": SCALE_STRINGS,
  "auction": AUCTION_STRINGS,
  "drawing": DRAWING_STRINGS,
  "dakheel": DAKHEEL_STRINGS,
  "one-hint": ONE_HINT_STRINGS,
  "word-chain": WORD_CHAIN_STRINGS,
  "fill-the-list": FILL_THE_LIST_STRINGS,
  "charades": CHARADES_STRINGS,
  "five-right": FIVE_RIGHT_STRINGS,
  "board-quiz": BOARD_QUIZ_STRINGS,
  "shared": GAME_SHARED_STRINGS,
} as const;

export const GAME_STRINGS = {
  ar: {
    ...MAFIA_STRINGS.ar,
    ...SECRET_HITLER_STRINGS.ar,
    ...CIPHER_STRINGS.ar,
    ...LETTERS_STRINGS.ar,
    ...WHO_AM_I_STRINGS.ar,
    ...SCALE_STRINGS.ar,
    ...AUCTION_STRINGS.ar,
    ...DRAWING_STRINGS.ar,
    ...DAKHEEL_STRINGS.ar,
    ...ONE_HINT_STRINGS.ar,
    ...WORD_CHAIN_STRINGS.ar,
    ...FILL_THE_LIST_STRINGS.ar,
    ...CHARADES_STRINGS.ar,
    ...FIVE_RIGHT_STRINGS.ar,
    ...BOARD_QUIZ_STRINGS.ar,
    ...GAME_SHARED_STRINGS.ar,
  },
  en: {
    ...MAFIA_STRINGS.en,
    ...SECRET_HITLER_STRINGS.en,
    ...CIPHER_STRINGS.en,
    ...LETTERS_STRINGS.en,
    ...WHO_AM_I_STRINGS.en,
    ...SCALE_STRINGS.en,
    ...AUCTION_STRINGS.en,
    ...DRAWING_STRINGS.en,
    ...DAKHEEL_STRINGS.en,
    ...ONE_HINT_STRINGS.en,
    ...WORD_CHAIN_STRINGS.en,
    ...FILL_THE_LIST_STRINGS.en,
    ...CHARADES_STRINGS.en,
    ...FIVE_RIGHT_STRINGS.en,
    ...BOARD_QUIZ_STRINGS.en,
    ...GAME_SHARED_STRINGS.en,
  },
} as const;
