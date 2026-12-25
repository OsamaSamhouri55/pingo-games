// The first character of a name, for avatars. It is a whole grapheme, so an emoji built from several code points
// (👩‍💻, 🇸🇦, 👍🏽) stays one picture instead of half of one. Arabic short-vowel marks are dropped, so "مُحَمَّد" shows "م".
const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
const ARABIC_MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g;

export function initial(name: string): string {
  const clean = name.trim();
  if (!clean) return "";
  // Browsers without Intl.Segmenter (older Firefox) fall back to the first code point, as before.
  const first = segmenter ? (segmenter.segment(clean)[Symbol.iterator]().next().value?.segment ?? "") : [...clean][0];
  return first.replace(ARABIC_MARKS, "") || first;
}
