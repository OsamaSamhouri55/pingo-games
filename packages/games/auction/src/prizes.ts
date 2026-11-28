// Prize cards for المزاد (Auction). Written for Pingo. The names are decorative: each card's point value is drawn
// at random when the game starts, so a name never tells you its value.
export interface Text { ar: string; en: string }
export const PRIZE_NAMES: Text[] = [
  { ar: "صندوق تمر", en: "A box of dates" }, { ar: "دلّة قهوة", en: "A coffee pot" }, { ar: "سجادة يدوية", en: "A handmade rug" },
  { ar: "فانوس قديم", en: "An old lantern" }, { ar: "ساعة جيب", en: "A pocket watch" }, { ar: "مفتاح ذهبي", en: "A golden key" },
  { ar: "صندوق خشب", en: "A wooden chest" }, { ar: "إبريق نحاس", en: "A copper jug" }, { ar: "مسبحة", en: "Prayer beads" },
  { ar: "خريطة قديمة", en: "An old map" }, { ar: "طبق مطرّز", en: "An embroidered tray" }, { ar: "قارورة رمل", en: "A sand bottle" },
];
// Possible point values of a prize card.
export const PRIZE_VALUES = [5, 10, 15, 20, 25, 30, 40, 50];
