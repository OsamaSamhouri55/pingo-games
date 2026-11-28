// Answer matching for typed answers (PLAN 5.4): normalise Arabic and English, then compare with
// the answer and its aliases, allowing one typo in words of 5+ letters.

const ARABIC_MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭ]/g; // tashkeel, shadda, hamza marks
const ARABIC_DIGITS = /[٠-٩]/g;

export function normaliseAnswer(raw: string): string {
  let s = raw.normalize("NFKD").toLowerCase(); // NFKD splits أ إ آ ؤ ئ into the base letter + a mark
  s = s.replace(/ـ/g, "");                 // tatweel
  s = s.replace(ARABIC_MARKS, "");
  s = s.replace(/[̀-ͯ]/g, "");        // Latin accents
  s = s.replace(ARABIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660));
  s = s.replace(/ة/g, "ه").replace(/ى/g, "ي");
  s = s.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return s
    .split(" ")
    .filter((w) => w && w !== "the")
    .map((w) => (w.startsWith("ال") && w.length > 3 ? w.slice(2) : w)) // the Arabic article
    .join(" ");
}

const key = (s: string) => normaliseAnswer(s).replace(/ /g, "");

export function levenshtein(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 1) return 2; // we only care about 0 or 1
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

// Returns the index of the matching entry (each entry = the accepted spellings of one answer), or -1.
export function matchAnswer(input: string, entries: { index: number; spellings: string[] }[]): number {
  const k = key(input);
  if (!k) return -1;
  for (const e of entries) if (e.spellings.some((s) => key(s) === k)) return e.index;
  if (k.length >= 5) {
    for (const e of entries) {
      if (e.spellings.some((s) => { const sk = key(s); return sk.length >= 5 && levenshtein(sk, k) <= 1; })) return e.index;
    }
  }
  return -1;
}
