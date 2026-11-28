// Arabic letter tiles: how many of each and what each is worth. Written for Pingo (our own values).
export const TILES: { ch: string; points: number; count: number }[] = [
  { ch: "ا", points: 1, count: 8 }, { ch: "ب", points: 2, count: 3 }, { ch: "ت", points: 2, count: 3 }, { ch: "ث", points: 3, count: 2 },
  { ch: "ج", points: 3, count: 2 }, { ch: "ح", points: 3, count: 2 }, { ch: "خ", points: 3, count: 2 }, { ch: "د", points: 2, count: 3 },
  { ch: "ذ", points: 3, count: 1 }, { ch: "ر", points: 1, count: 4 }, { ch: "ز", points: 2, count: 2 }, { ch: "س", points: 2, count: 3 },
  { ch: "ش", points: 3, count: 2 }, { ch: "ص", points: 3, count: 2 }, { ch: "ض", points: 3, count: 1 }, { ch: "ط", points: 3, count: 2 },
  { ch: "ظ", points: 3, count: 1 }, { ch: "ع", points: 2, count: 3 }, { ch: "غ", points: 3, count: 2 }, { ch: "ف", points: 2, count: 3 },
  { ch: "ق", points: 3, count: 2 }, { ch: "ك", points: 2, count: 3 }, { ch: "ل", points: 1, count: 5 }, { ch: "م", points: 2, count: 4 },
  { ch: "ن", points: 1, count: 4 }, { ch: "ه", points: 2, count: 3 }, { ch: "و", points: 1, count: 4 }, { ch: "ي", points: 1, count: 4 },
];
export const POINTS: Record<string, number> = Object.fromEntries(TILES.map((t) => [t.ch, t.points]));
