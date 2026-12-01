// Every UI string (PLAN section 2: ar and en, no hard-coded text). The strings are kept by area (ARCH-009) and merged here.
import { CORE_STRINGS } from "./core";
import { GAME_STRINGS } from "./games";

export type Lang = "ar" | "en";

export const STRINGS = {
  ar: { ...CORE_STRINGS.ar, ...GAME_STRINGS.ar },
  en: { ...CORE_STRINGS.en, ...GAME_STRINGS.en },
} as const;
