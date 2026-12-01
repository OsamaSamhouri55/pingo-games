// "جماد | نبات | إنسان | بلاد": the game shows some letters of the answer; the team names the word.
import { letters, t, type Question } from "./kit";

const KIND = t("جماد | نبات | إنسان | بلاد", "Thing | Plant | Person | Country");

export const LETTERS_PACK: Question[] = [
  letters("letters-thing", 1, KIND, t("كرسي", "Chair")),
  letters("letters-thing", 1, KIND, t("زيتون", "Olive")),
  letters("letters-thing", 2, KIND, t("قلم", "Pen")),
  letters("letters-thing", 2, KIND, t("بصل", "Onion")),
  letters("letters-thing", 3, KIND, t("طبيب", "Doctor")),
  letters("letters-thing", 3, KIND, t("الأردن", "Jordan")),
  letters("letters-thing", 4, KIND, t("مفتاح", "Key")),
  letters("letters-thing", 4, KIND, t("نعنع", "Mint")),
  letters("letters-thing", 5, KIND, t("مزارع", "Farmer")),
  letters("letters-thing", 5, KIND, t("سوريا", "Syria")),
];
