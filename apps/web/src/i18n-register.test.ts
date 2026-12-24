import { describe, expect, it } from "vitest";
import { STRINGS } from "./lib/i18n";

// A11Y-026, decided 25 Dec 2026: group actions use the plural (افتحوا, اكتبوا ...); anything one player reads or does on
// their own phone uses the singular (افتح, اكتب ...). Only the keys below are group copy. Every other short UI string
// must not use a plural imperative, so a new group line has to be listed here on purpose.
const GROUP_KEYS = [
  "joinHint", "lobbyHeadline", "lobbySub", "qrCaption", "joinCodeTitle", "scanHint", "share",
  "chooseNarrator", "pickNarrator", "drChipTv", "drawing",
];
const PLURAL_IMPERATIVES = [
  "افتحوا", "اكتبوا", "انتظروا", "ادخلوا", "اضغطوا", "شاركوا", "اطلبوا", "اسحبوا", "ابدأوا", "انقروا", "أدخلوا",
  "أكملوا", "تابعوا", "ارفعوا", "امسحوا", "ارسموا", "اقرأوا", "أرسلوا", "ارجعوا", "انضموا", "أضيفوا", "اختاروا",
];
const PLURAL = new RegExp(`(?<![\\u0600-\\u06FF])(${PLURAL_IMPERATIVES.join("|")})(?![\\u0600-\\u06FF])`);
// Long strings (FAQ answers) use past-tense plurals such as "الذين شاركوا", so only short UI strings are checked.
const SHORT = 80;

// Flatten the Arabic table to leaf key -> values (a key can appear in more than one table).
function leaves(o: unknown, key = "", out: Array<[string, string]> = []): Array<[string, string]> {
  if (typeof o === "string") out.push([key, o]);
  else if (Array.isArray(o)) o.forEach((v) => leaves(v, key, out));
  else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) leaves(v, k, out);
  return out;
}

describe("the Arabic UI uses the plural for group actions and the singular for one player (A11Y-026)", () => {
  const all = leaves(STRINGS.ar);

  it("every group line keeps its plural imperative", () => {
    for (const key of GROUP_KEYS) {
      const values = all.filter(([k]) => k === key).map(([, v]) => v);
      expect(values.length, key).toBeGreaterThan(0);
      expect(values.some((v) => PLURAL.test(v)), key).toBe(true);
    }
  });

  it("no other short UI line uses a plural imperative", () => {
    const hits = all
      .filter(([k, v]) => !GROUP_KEYS.includes(k) && v.length < SHORT && PLURAL.test(v))
      .map(([k, v]) => `${k}: ${v}`);
    expect(hits).toEqual([]);
  });
});
