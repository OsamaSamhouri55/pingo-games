// Building blocks for writing questions. Every pack is written for Pingo (PLAN: no copied content).

export interface Text { ar: string; en: string }
export type Difficulty = 1 | 2 | 3 | 4 | 5;
export type QType = "mcq" | "open" | "letters" | "order" | "dotless" | "charades" | "clues" | "image";

export interface Question {
  id: string;
  category: string;
  type: QType;
  difficulty: Difficulty;
  q: Text;          // the prompt (letters: the word's kind; charades/clues: a label)
  a: Text;          // the correct answer
  options: Text[];  // mcq: options (first written = correct); order: items in the correct order
  clues?: Text[];   // clues: revealed one by one
  review?: true;    // a fact the owner should double-check
  image?: string;   // image questions: the picture shown on the TV (a path under public/)
}

export const t = (ar: string, en: string): Text => ({ ar, en });

// Stable ids from the content, so a running game survives adding questions later.
function idOf(category: string, text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return `${category}-${h.toString(36)}`;
}
const base = (category: string, type: QType, difficulty: Difficulty, q: Text, a: Text, options: Text[] = [], review?: true): Question =>
  ({ id: idOf(category, `${type}|${q.en}|${a.en}`), category, type, difficulty, q, a, options, ...(review ? { review } : {}) });

export const mcq = (category: string, d: Difficulty, q: Text, correct: Text, wrong: Text[], review?: true) =>
  base(category, "mcq", d, q, correct, [correct, ...wrong], review);
export const open = (category: string, d: Difficulty, q: Text, a: Text, review?: true) => base(category, "open", d, q, a, [], review);
// Some letters of the answer are shown (جماد | نبات | إنسان, لاعب | نادي | مدرب, English letters).
export const letters = (category: string, d: Difficulty, kind: Text, a: Text, review?: true) => base(category, "letters", d, kind, a, [], review);
// Items written in the correct order; the game shuffles them.
export const order = (category: string, d: Difficulty, q: Text, items: Text[], review?: true) =>
  base(category, "order", d, q, t(items.map((x) => x.ar).join("، "), items.map((x) => x.en).join(", ")), items, review);
// An Arabic phrase shown without its dots.
export const dotless = (category: string, d: Difficulty, phrase: Text) =>
  base(category, "dotless", d, t("اقرأ الجملة بدون نقاط", "Read the Arabic phrase without its dots"), phrase);
// One player sees the word on their phone and acts it out without a word.
export const charades = (category: string, d: Difficulty, word: Text) => base(category, "charades", d, t("ولا كلمة", "Charades"), word);
// Clues revealed one by one by the host.
export const clues = (category: string, d: Difficulty, label: Text, a: Text, hints: Text[], review?: true) =>
  ({ ...base(category, "clues", d, label, a, [], review), clues: hints });

// ---- display helpers (used by the game views)

const DOTLESS: Record<string, string> = {
  "ب": "ٮ", "ت": "ٮ", "ث": "ٮ", "ن": "ں", "ي": "ى", "ئ": "ى", "ج": "ح", "خ": "ح", "ذ": "د", "ز": "ر",
  "ش": "س", "ض": "ص", "ظ": "ط", "غ": "ع", "ف": "ڡ", "ق": "ٯ", "ة": "ه",
};
export const toDotless = (s: string) => [...s].map((c) => DOTLESS[c] ?? c).join("");

// Shows roughly every third letter: "زيتون" → "ز _ _ و _".
export function letterPattern(word: string): string {
  let i = 0;
  return [...word].map((c) => {
    if (c === " ") return "  ";
    const shown = i === 0 || i % 3 === 0;
    i += 1;
    return shown ? c : "_";
  }).join(" ");
}
