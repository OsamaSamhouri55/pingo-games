// Charades words (مثّل), written for Pingo. Each has an Arabic and an English word.
// `category` is used by the drawing game's category setting; charades uses every word.
export type WordCategory = "food" | "house" | "animals" | "actions";
export interface Word { ar: string; en: string; category?: WordCategory }
export const WORDS: Word[] = [
  { ar: "طيارة", en: "airplane" }, { ar: "سمكة", en: "fish", category: "animals" }, { ar: "قطة", en: "cat", category: "animals" }, { ar: "جمل", en: "camel", category: "animals" },
  { ar: "عصفور", en: "sparrow", category: "animals" }, { ar: "فيل", en: "elephant", category: "animals" }, { ar: "قرد", en: "monkey", category: "animals" }, { ar: "أرنب", en: "rabbit", category: "animals" },
  { ar: "تفاحة", en: "apple", category: "food" }, { ar: "بطيخة", en: "watermelon", category: "food" }, { ar: "موزة", en: "banana", category: "food" }, { ar: "بيتزا", en: "pizza", category: "food" },
  { ar: "قهوة", en: "coffee", category: "food" }, { ar: "مكنسة", en: "broom", category: "house" }, { ar: "مفتاح", en: "key", category: "house" }, { ar: "ساعة", en: "clock", category: "house" },
  { ar: "نظارة", en: "glasses", category: "house" }, { ar: "مظلة", en: "umbrella", category: "house" }, { ar: "سيارة", en: "car" }, { ar: "دراجة", en: "bicycle" },
  { ar: "سباحة", en: "swimming", category: "actions" }, { ar: "رقص", en: "dancing", category: "actions" }, { ar: "طبخ", en: "cooking", category: "actions" }, { ar: "نوم", en: "sleeping", category: "actions" },
  { ar: "ضحك", en: "laughing", category: "actions" }, { ar: "بكاء", en: "crying", category: "actions" }, { ar: "جري", en: "running", category: "actions" }, { ar: "قفز", en: "jumping", category: "actions" },
  { ar: "تصوير", en: "taking a photo", category: "actions" }, { ar: "هاتف", en: "phone", category: "house" }, { ar: "كرة قدم", en: "football", category: "actions" }, { ar: "ملاكمة", en: "boxing", category: "actions" },
  { ar: "تسلق الجبال", en: "mountain climbing", category: "actions" }, { ar: "غوص", en: "diving", category: "actions" }, { ar: "طائرة ورقية", en: "kite" }, { ar: "مطر", en: "rain" },
  { ar: "شمس", en: "sun" }, { ar: "ثلج", en: "snow" }, { ar: "بحر", en: "sea" }, { ar: "جبل", en: "mountain" },
  { ar: "صحراء", en: "desert" }, { ar: "مطار", en: "airport" }, { ar: "مستشفى", en: "hospital" }, { ar: "مدرسة", en: "school" },
  { ar: "مطعم", en: "restaurant" }, { ar: "سوق", en: "market" }, { ar: "حفلة", en: "party" }, { ar: "عرس", en: "wedding" },
  { ar: "مطر غزير", en: "heavy rain" }, { ar: "طفل يبكي", en: "crying baby" }, { ar: "رجل نائم", en: "sleeping man" }, { ar: "مصارع", en: "wrestler" },
  { ar: "مهندس", en: "engineer" }, { ar: "طبيب", en: "doctor" }, { ar: "شرطي", en: "police officer" }, { ar: "طباخ", en: "chef" },
  // added 29 Nov 2026 so each drawing category has at least 12 words
  { ar: "خبز", en: "bread", category: "food" }, { ar: "فلافل", en: "falafel", category: "food" }, { ar: "زيتون", en: "olives", category: "food" },
  { ar: "شاي", en: "tea", category: "food" }, { ar: "بوظة", en: "ice cream", category: "food" }, { ar: "كعكة", en: "cake", category: "food" },
  { ar: "ليمونة", en: "lemon", category: "food" },
  { ar: "سرير", en: "bed", category: "house" }, { ar: "كرسي", en: "chair", category: "house" }, { ar: "لمبة", en: "lamp", category: "house" },
  { ar: "باب", en: "door", category: "house" }, { ar: "شباك", en: "window", category: "house" }, { ar: "تلفزيون", en: "television", category: "house" },
  { ar: "حصان", en: "horse", category: "animals" }, { ar: "بقرة", en: "cow", category: "animals" }, { ar: "دجاجة", en: "chicken", category: "animals" },
  { ar: "أسد", en: "lion", category: "animals" }, { ar: "أفعى", en: "snake", category: "animals" },
];

// Word level, for the setup's word-level choice. A first pass by the engineer: owner to review.
// easy: a single everyday thing. hard: actions and phrases. mixed: everything else (the default uses every word).
const EASY = new Set(["طيارة", "سمكة", "قطة", "فيل", "قرد", "أرنب", "تفاحة", "موزة", "بيتزا", "مفتاح", "ساعة", "سيارة", "دراجة",
  "شمس", "مطر", "بحر", "جبل", "هاتف", "باب", "كرسي", "سرير", "خبز", "شاي", "حصان", "بقرة", "دجاجة", "أسد", "كعكة", "ثلج", "مظلة"]);
export type WordLevel = "easy" | "mixed" | "hard";
export const levelOf = (w: Word): WordLevel => (EASY.has(w.ar) ? "easy" : w.category === "actions" || w.ar.includes(" ") ? "hard" : "mixed");

