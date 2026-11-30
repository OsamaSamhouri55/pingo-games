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
// The combined open-source list (see NOTICE.md). Built on first use, not at import: building it cost about 100 ms on
// every new Room isolate (PERF-007).
import { ARABIC_WORDS_RAW } from "./arabic-words-data";
let built: Set<string> | null = null;
export function getDictionary(): Set<string> {
  return (built ??= new Set([...STARTER_WORDS, ...ARABIC_WORDS_RAW.split("\n").filter(Boolean)]));
}
