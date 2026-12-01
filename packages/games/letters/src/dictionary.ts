// STARTER word list only: common Arabic words written for Pingo. The full dictionary must be supplied by the owner
// (with its licence checked) and passed to the game in place of this list.
export const STARTER_WORDS: string[] = [
  "بيت", "قلم", "كتاب", "باب", "مطر", "شمس", "قمر", "نار", "ماء", "بحر", "جبل", "نهر", "شجر", "ورد", "طير", "سمك",
  "قطة", "كلب", "حصان", "جمل", "بقرة", "دجاجة", "أسد", "فيل", "ولد", "بنت", "أمّ", "أب", "أخ", "أخت", "عم", "خال",
  "سيارة", "طريق", "مدينة", "قرية", "مدرسة", "طبيب", "شرطي", "مزارع", "عامل", "صديق", "حب", "فرح", "حزن", "نوم", "أكل", "شرب",
  "ليل", "نهار", "صباح", "مساء", "يوم", "شهر", "سنة", "عام", "وقت", "ساعة", "دقيقة", "ثانية", "رمل", "ملح", "سكر", "خبز",
  "لبن", "زيت", "عسل", "تمر", "تين", "عنب", "رمان", "موز", "برتقال", "ليمون", "بطيخ", "خيار", "بصل", "ثوم", "جزر", "فلفل",
  "ملعب", "كرة", "لعب", "سفر", "قطار", "طائرة", "مركب", "عجلة", "مفتاح", "نافذة", "سقف", "جدار", "أرض", "سماء", "نجم", "غيم",
  "ثلج", "برد", "حر", "ريح", "موج", "صخر", "وادي", "صحراء", "واحة", "غابة", "زهرة", "ورقة", "غصن", "جذر", "ثمرة", "بذرة",
];
// The combined open-source list (see NOTICE.md): one word per line, sorted in code-unit order, no duplicates (tested).
// It is searched in place, by bisection over the text, so nothing is built at start-up (PERF-007).
const STARTER = new Set(STARTER_WORDS);

// The full list is a public file (apps/web/public/dictionary.txt), not part of the Worker bundle (ARCH-024). The server
// fetches it once per isolate and passes its text here. The file is one word per line, sorted, with no duplicates.

// Is `word` on the list? Each step reads the line at the middle of the remaining text and compares it with `word`.
export function inWordList(word: string, text: string): boolean {
  let lo = 0;
  let hi = text.length;
  // Each step at least halves [lo, hi), so ~23 steps cover this list. The cap only stops a future bug from hanging the room.
  for (let steps = 0; lo < hi && steps < 64; steps++) {
    const mid = lo + ((hi - lo) >> 1);
    // The line that contains character `mid` (its newline, if any, is at or after mid), so start <= mid < hi always.
    const previous = mid > 0 ? text.lastIndexOf("\n", mid - 1) : -1;
    const start = Math.max(lo, previous + 1);
    let end = text.indexOf("\n", start);
    if (end === -1) end = text.length;
    const line = text.slice(start, end);
    if (line === word) return true;
    if (line < word) lo = end + 1;
    else hi = start;
  }
  return false;
}

// What the game checks a word against: the starter list, then the full list (given as its text).
export function dictionaryOf(text: string): { has(word: string): boolean } {
  return { has: (word) => STARTER.has(word) || inWordList(word, text) };
}
