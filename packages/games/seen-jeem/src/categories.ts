// Category names for Seen Jeem, for the web. No question packs here: the web only needs names (PERF-002).
import { CATEGORIES } from "./registry";

export type SJCategoryId = string;
// Names for every category on the owner's list (categories without questions yet are listed, not played).
export const SJ_CATEGORIES = CATEGORIES.map((c) => ({ id: c.id, ar: c.ar, en: c.en, kind: c.kind }));
