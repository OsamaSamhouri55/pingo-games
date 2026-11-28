// Short helpers for writing bilingual question packs: [Arabic, English] pairs.
import { mcq, t, type Difficulty, type Question } from "./kit";
export type L = [string, string];
export const M = (cat: string, d: Difficulty, q: L, a: L, wrong: L[], review?: true): Question =>
  mcq(cat, d, t(q[0], q[1]), t(a[0], a[1]), wrong.map((w) => t(w[0], w[1])), review);
