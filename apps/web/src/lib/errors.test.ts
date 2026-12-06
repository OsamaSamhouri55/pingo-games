import { describe, expect, it } from "vitest";
import { ERROR_CODES } from "@pingo/shared/light";
import { errorKey, errorText } from "./errors";
import { STRINGS } from "./i18n";

describe("error messages (ARCH-021)", () => {
  it("every code has a message in both languages", () => {
    for (const code of ERROR_CODES) {
      for (const lang of ["ar", "en"] as const) {
        expect(errorText(STRINGS[lang], code), `${lang} ${code}`).toBeTruthy();
      }
    }
  });
  it("the lockout and the missing-questions cases have their own messages", () => {
    expect(errorKey("too_many_attempts")).toBe("errorLockout");
    expect(errorKey("not_enough_questions")).toBe("errorNotEnoughQuestions");
    expect(errorText(STRINGS.en, "too_many_attempts")).toBe(STRINGS.en.errorLockout);
  });
  it("an unknown code falls back to the generic message", () => {
    expect(errorText(STRINGS.en, "not_a_real_code")).toBe(STRINGS.en.errorGeneric);
  });
  it("the list has no duplicates", () => {
    expect(new Set(ERROR_CODES).size).toBe(ERROR_CODES.length);
  });
});
