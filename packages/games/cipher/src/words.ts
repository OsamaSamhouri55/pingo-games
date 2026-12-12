// The Cipher (شفرة) word bank: 150 general nouns, each with its English pair at the same index.
// The Arabic list is from the Pingo design assets (content/words.json, key "cipher"). The English pairs were drafted for
// A11Y-031 and need the owner's review before release.
const PAIRS: [ar: string, en: string][] = [
  ["بحر", "ocean"], ["جبل", "mountain"], ["نهر", "river"], ["غابة", "forest"], ["صحراء", "desert"],
  ["شمس", "sun"], ["قمر", "moon"], ["نجمة", "star"], ["غيمة", "cloud"], ["مطر", "rain"],
  ["ثلج", "snow"], ["برق", "lightning"], ["رعد", "thunder"], ["قلب", "heart"], ["عين", "eye"],
  ["يد", "hand"], ["رجل", "leg"], ["رأس", "head"], ["أذن", "ear"], ["فم", "mouth"],
  ["كتف", "shoulder"], ["جسر", "bridge"], ["باب", "door"], ["نافذة", "window"], ["سقف", "roof"],
  ["درج", "steps"], ["بيت", "house"], ["قلعة", "castle"], ["مدرسة", "school"], ["سوق", "market"],
  ["مطعم", "restaurant"], ["مقهى", "cafe"], ["فندق", "hotel"], ["مستشفى", "hospital"], ["مطار", "terminal"],
  ["محطة", "station"], ["ملعب", "stadium"], ["مسرح", "theatre"], ["متحف", "museum"], ["مكتبة", "library"],
  ["جامعة", "university"], ["حديقة", "garden"], ["شاطئ", "beach"], ["ميناء", "harbour"], ["سفينة", "ship"],
  ["طائرة", "jet"], ["قطار", "tram"], ["سيارة", "car"], ["دراجة", "bicycle"], ["حافلة", "bus"],
  ["شارع", "road"], ["نفق", "tunnel"], ["خيمة", "tent"], ["فانوس", "lantern"], ["سراج", "lamp"],
  ["شمعة", "candle"], ["كرسي", "seat"], ["طاولة", "table"], ["سرير", "bed"], ["مرآة", "mirror"],
  ["ساعة", "watch"], ["مفتاح", "key"], ["قفل", "lock"], ["حبل", "rope"], ["سلم", "ladder"],
  ["مقص", "scissors"], ["إبرة", "needle"], ["خيط", "thread"], ["قلم", "quill"], ["دفتر", "journal"],
  ["كتاب", "book"], ["صفحة", "page"], ["قصة", "story"], ["شعر", "poetry"], ["أغنية", "song"],
  ["لحن", "melody"], ["طبل", "drum"], ["عود", "lute"], ["ناي", "pipe"], ["رقص", "dance"],
  ["لوحة", "painting"], ["فرشاة", "brush"], ["لون", "colour"], ["ورقة", "leaf"], ["شجرة", "tree"],
  ["وردة", "rose"], ["زيتون", "olive"], ["تفاحة", "apple"], ["برتقال", "orange"], ["خبز", "bread"],
  ["جبنة", "cheese"], ["لبن", "milk"], ["عسل", "honey"], ["ملح", "salt"], ["فلفل", "pepper"],
  ["ثوب", "dress"], ["حذاء", "shoe"], ["قبعة", "hat"], ["شال", "shawl"], ["عقد", "necklace"],
  ["خاتم", "ring"], ["ذهب", "gold"], ["فضة", "silver"], ["حجر", "stone"], ["رمل", "sand"],
  ["تراب", "dust"], ["طين", "mud"], ["ماء", "water"], ["نار", "fire"], ["هواء", "air"],
  ["صوت", "voice"], ["ظل", "shadow"], ["حلم", "dream"], ["ذكرى", "memory"], ["سر", "secret"],
  ["أمل", "hope"], ["حب", "love"], ["سفر", "journey"], ["عيد", "festival"], ["وعد", "promise"],
  ["قرار", "decision"], ["جواز", "passport"], ["خريطة", "map"], ["بوصلة", "compass"], ["منارة", "beacon"],
  ["سور", "wall"], ["ميدان", "plaza"], ["عمود", "pillar"], ["نقطة", "dot"], ["خط", "line"],
  ["دائرة", "circle"], ["مربع", "square"], ["كوكب", "planet"], ["مدار", "orbit"], ["صاروخ", "rocket"],
  ["ريح", "breeze"], ["ضباب", "fog"], ["صقر", "falcon"], ["أسد", "lion"], ["ذئب", "wolf"],
  ["غزال", "gazelle"], ["نملة", "termite"], ["حوت", "whale"], ["نسر", "eagle"], ["بطريق", "penguin"],
  ["زرافة", "giraffe"], ["نحلة", "bee"], ["ثعبان", "snake"], ["مكتب", "office"], ["كهف", "cave"],
];

export const WORDS: string[] = PAIRS.map(([ar]) => ar);
export const WORDS_EN: string[] = PAIRS.map(([, en]) => en);
