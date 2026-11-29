// One list of the 16 games for the host: the id the engine uses, the cover file, and the names as the app shows them
// today. The names must match the translations in lib/i18n.ts (a test checks this).

export type GameId =
  | "mafia" | "dakheel" | "secretHitler" | "fillList" | "charades" | "whoAmI" | "drawing" | "wordChain"
  | "fiveRight" | "letters" | "scale" | "oneHint" | "auction" | "cipher" | "seenJeem" | "boardQuiz";

export interface CatalogGame { id: GameId; cover: string; name: { ar: string; en: string } }

export const GAMES: CatalogGame[] = [
  { id: "mafia", cover: "mafia", name: { ar: "مافيا", en: "Mafia" } },
  { id: "dakheel", cover: "al-dakheel", name: { ar: "الدخيل", en: "Al-Dakheel" } },
  { id: "secretHitler", cover: "secret-cabinet", name: { ar: "سيكريت هيتلر", en: "Secret Hitler" } },
  { id: "fillList", cover: "fill-list", name: { ar: "عبّي القائمة", en: "Fill the List" } },
  { id: "charades", cover: "charades", name: { ar: "مثّل", en: "Charades" } },
  { id: "whoAmI", cover: "who-am-i", name: { ar: "أنا مين", en: "Who am I" } },
  { id: "drawing", cover: "drawing", name: { ar: "ارسم وخمّن", en: "Draw & guess" } },
  { id: "wordChain", cover: "word-chain", name: { ar: "سلسلة الكلمات", en: "Word chain" } },
  { id: "fiveRight", cover: "five-right", name: { ar: "خمسة صح", en: "Five right" } },
  { id: "letters", cover: "letters", name: { ar: "حروف", en: "Letters" } },
  { id: "scale", cover: "scale", name: { ar: "المقياس", en: "The Scale" } },
  { id: "oneHint", cover: "one-hint", name: { ar: "تلميح واحد", en: "One hint" } },
  { id: "auction", cover: "auction", name: { ar: "المزاد", en: "Auction" } },
  { id: "cipher", cover: "cipher", name: { ar: "شفرة", en: "Cipher" } },
  { id: "seenJeem", cover: "answer-right", name: { ar: "جاوب صح", en: "Answer Right" } },
  { id: "boardQuiz", cover: "board-quiz", name: { ar: "جاوب بالرقم", en: "Answer by number" } },
];
