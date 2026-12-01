// Seen Jeem category names: the owner's list. Imports only the registry, never the question banks, so the web
// app can show category names without loading every pack (PERF-001).
import { CATEGORIES } from "./registry";

export type SJCategoryId = string;
// Names for every category on the owner's list (categories without questions yet are listed, not played).
export const SJ_CATEGORIES = CATEGORIES.map((c) => ({ id: c.id, ar: c.ar, en: c.en, kind: c.kind }));
