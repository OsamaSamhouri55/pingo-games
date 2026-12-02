// The normalisation in NOTICE.md (ARCH-030): the letters on the tiles only. Returns the normalised word, or null if the
// word has any other character.
const DIACRITICS = /[ً-ٰٟـ]/g; // harakat, sukun, superscript alef, tatweel
const ARABIC_LETTERS = /^[ء-ي]+$/;

export function normalise(word) {
  if (!word) return null;
  const n = word
    .replace(DIACRITICS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/[ىئ]/g, "ي")
    .replace(/ؤ/g, "و");
  return ARABIC_LETTERS.test(n) ? n : null;
}
