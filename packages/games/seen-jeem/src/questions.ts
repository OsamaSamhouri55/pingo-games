// The Seen Jeem question bank: every pack, and the category list.
import { STARTER } from "./pack-starter";
import { JORDAN } from "./pack-jordan";
import { LETTERS_PACK } from "./pack-letters";
import { TEXT_1 } from "./pack-text-1";
import { IMAGE_PACK } from "./pack-images";
import { TEXT_2 } from "./pack-text-2";
import { FOOTBALL } from "./pack-football";
import { TEXT_3 } from "./pack-text-3";
import { TEXT_4 } from "./pack-text-4";
import { STAGE2_BATCH1 } from "./pack-stage2-batch1";
import { STAGE2_BATCH2 } from "./pack-stage2-batch2";
import { STAGE2_BATCH3 } from "./pack-stage2-batch3";
import { STAGE2_BATCH4 } from "./pack-stage2-batch4";
import { STAGE2_BATCH5 } from "./pack-stage2-batch5";
import { STAGE2_BATCH6 } from "./pack-stage2-batch6";
import { STAGE2_BATCH7 } from "./pack-stage2-batch7";
import { STAGE2_BATCH8 } from "./pack-stage2-batch8";
import { CLUES_ORDER } from "./pack-clues-order";
import { CAPITALS_WD } from "./pack-capitals";
import { BATCH_5 } from "./pack-batch-5";
import { CLUES_BATCH_6 } from "./pack-clues-batch6";
import { ENGLISH_LETTERS } from "./pack-english-letters";
import { CATEGORIES } from "./registry";
import type { Question, Text } from "./kit";

export type { Question, Text };

const BASE_QUESTIONS: Question[] = [...STARTER, ...JORDAN, ...LETTERS_PACK, ...TEXT_1, ...TEXT_2, ...FOOTBALL, ...TEXT_3, ...TEXT_4, ...STAGE2_BATCH1, ...STAGE2_BATCH2, ...STAGE2_BATCH3, ...STAGE2_BATCH4, ...STAGE2_BATCH5, ...STAGE2_BATCH6, ...STAGE2_BATCH7, ...STAGE2_BATCH8, ...CLUES_ORDER, ...IMAGE_PACK];
// The Wikidata capitals batch skips questions the bank already has (same id = same question).
const BASE_IDS = new Set(BASE_QUESTIONS.map((q) => q.id));
export const QUESTIONS: Question[] = [...BASE_QUESTIONS, ...CAPITALS_WD.filter((q) => !BASE_IDS.has(q.id)), ...BATCH_5.filter((q) => !BASE_IDS.has(q.id)), ...CLUES_BATCH_6.filter((q) => !BASE_IDS.has(q.id)), ...ENGLISH_LETTERS.filter((q) => !BASE_IDS.has(q.id))];
export const QUESTION_BY_ID: ReadonlyMap<string, Question> = new Map(QUESTIONS.map((q) => [q.id, q]));

export type SJCategoryId = string;
// Names for every category on the owner's list (categories without questions yet are listed, not played).
export const SJ_CATEGORIES = CATEGORIES.map((c) => ({ id: c.id, ar: c.ar, en: c.en, kind: c.kind }));
