// "حروف إنجليزية" (English letters): the game shows some letters of an English word; the team names the word.
// Written for Pingo. Answers are common English words.
import { letters, t, type Question } from "./kit";

const KIND = t("كلمة إنجليزية", "English word");

export const ENGLISH_LETTERS: Question[] = [
  letters("english-letters", 1, KIND, t("Apple", "Apple")),
  letters("english-letters", 1, KIND, t("Water", "Water")),
  letters("english-letters", 1, KIND, t("House", "House")),
  letters("english-letters", 2, KIND, t("Window", "Window")),
  letters("english-letters", 2, KIND, t("Garden", "Garden")),
  letters("english-letters", 2, KIND, t("Kitchen", "Kitchen")),
  letters("english-letters", 3, KIND, t("Mountain", "Mountain")),
  letters("english-letters", 3, KIND, t("Umbrella", "Umbrella")),
  letters("english-letters", 3, KIND, t("Elephant", "Elephant")),
  letters("english-letters", 4, KIND, t("Telephone", "Telephone")),
  letters("english-letters", 4, KIND, t("Hospital", "Hospital")),
  letters("english-letters", 5, KIND, t("Chocolate", "Chocolate")),
];
