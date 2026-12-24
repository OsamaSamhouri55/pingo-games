import hostSettings from "./host-settings.json";
// One list of the 16 games for the host: the id the engine uses, the cover file, and the names as the app shows them
// today. The ids come from @pingo/shared (ARCH-001). The record below must have every id, so a missing game fails the
// typecheck. The names must match the translations in lib/i18n.ts (a test checks this).
import type { StartGameId } from "@pingo/shared/light";

export type GameId = StartGameId;

export interface CatalogGame { id: GameId; cover: string; name: { ar: string; en: string } }

const DETAILS: Record<GameId, { cover: string; name: { ar: string; en: string } }> = {
  mafia: { cover: "mafia", name: { ar: "مافيا", en: "Mafia" } },
  dakheel: { cover: "al-dakheel", name: { ar: "الدخيل", en: "Al-Dakheel" } },
  secretHitler: { cover: "secret-cabinet", name: { ar: "الكابينة السرية", en: "The Secret Cabinet" } },
  fillList: { cover: "fill-list", name: { ar: "عبّي القائمة", en: "Fill the List" } },
  charades: { cover: "charades", name: { ar: "مثّل", en: "Charades" } },
  whoAmI: { cover: "who-am-i", name: { ar: "أنا مين", en: "Who am I" } },
  drawing: { cover: "drawing", name: { ar: "ارسموا وخمّن", en: "Draw & guess" } },
  wordChain: { cover: "word-chain", name: { ar: "سلسلة الكلمات", en: "Word chain" } },
  fiveRight: { cover: "five-right", name: { ar: "خمسة صح", en: "Five right" } },
  letters: { cover: "letters", name: { ar: "حروف", en: "Letters" } },
  scale: { cover: "scale", name: { ar: "المقياس", en: "The Scale" } },
  oneHint: { cover: "one-hint", name: { ar: "تلميح واحد", en: "One hint" } },
  auction: { cover: "auction", name: { ar: "المزاد", en: "Auction" } },
  cipher: { cover: "cipher", name: { ar: "شفرة", en: "Cipher" } },
  seenJeem: { cover: "answer-right", name: { ar: "جاوب صح", en: "Answer Right" } },
  boardQuiz: { cover: "board-quiz", name: { ar: "جاوب بالرقم", en: "Answer by number" } },
};

// Picker order: the order of the entries above (the picker shows the games in this order).
export const GAMES: CatalogGame[] = (Object.keys(DETAILS) as GameId[]).map((id) => ({ id, ...DETAILS[id] }));


// The player range shown on a library card: "4–10" when the game has a maximum, "4+" when it does not.
export function playerRange(id: string): string {
  const g = (hostSettings.games as { id: string; minPlayers?: number; maxPlayers?: number }[]).find((x) => x.id === id);
  if (!g || g.minPlayers === undefined) return "";
  return g.maxPlayers ? `${g.minPlayers}–${g.maxPlayers}` : `${g.minPlayers}+`;
}

// The fewest players a game can start with (from the host settings), or undefined when the game does not say.
export function minPlayers(id: string): number | undefined {
  return (hostSettings.games as { id: string; minPlayers?: number }[]).find((x) => x.id === id)?.minPlayers;
}
