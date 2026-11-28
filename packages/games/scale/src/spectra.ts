// Original spectra for المقياس (The Scale): a secret target sits somewhere between two opposite words.
// Written for Pingo. Each pair is {left, right}; the target 0 is at the left word, 100 at the right one.
export interface Spectrum { ar: [string, string]; en: [string, string] }

export const SPECTRA: Spectrum[] = [
  { ar: ["بارد", "حار"], en: ["Cold", "Hot"] },
  { ar: ["قديم", "جديد"], en: ["Old", "New"] },
  { ar: ["صغير", "كبير"], en: ["Small", "Big"] },
  { ar: ["بطيء", "سريع"], en: ["Slow", "Fast"] },
  { ar: ["ثقيل", "خفيف"], en: ["Heavy", "Light"] },
  { ar: ["ممل", "ممتع"], en: ["Boring", "Fun"] },
  { ar: ["رخيص", "غالي"], en: ["Cheap", "Expensive"] },
  { ar: ["هادئ", "صاخب"], en: ["Quiet", "Loud"] },
  { ar: ["سهل", "صعب"], en: ["Easy", "Hard"] },
  { ar: ["ناعم", "خشن"], en: ["Soft", "Rough"] },
  { ar: ["قريب", "بعيد"], en: ["Near", "Far"] },
  { ar: ["مُرّ", "حلو"], en: ["Bitter", "Sweet"] },
  { ar: ["ضعيف", "قوي"], en: ["Weak", "Strong"] },
  { ar: ["حزين", "سعيد"], en: ["Sad", "Happy"] },
  { ar: ["بسيط", "معقد"], en: ["Simple", "Complicated"] },
  { ar: ["تقليدي", "عصري"], en: ["Traditional", "Modern"] },
  { ar: ["شتوي", "صيفي"], en: ["Winter", "Summer"] },
  { ar: ["مزدحم", "فارغ"], en: ["Crowded", "Empty"] },
];
