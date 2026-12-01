# Word list notice

`arabic-words.txt` is a combined Arabic word list built from three open-source sources, normalised to the letters on
our tiles (diacritics removed; أ إ آ ٱ → ا; ة → ه; ى ئ → ي; ؤ → و; words with other letters dropped):

- **Arramooz** (Arabic morphological dictionary) — https://github.com/linuxscout/arramooz — GPL-2.0
- **AyaSpell** Arabic spelling dictionary (alias list) — https://github.com/mohataher/ayaspell — used under GPL-2.0
- **ArabicLT** (plurals, synonyms, antonyms) — https://github.com/mdanok/ArabicLT — MIT

Because the list includes GPL-2.0 material, the combined list is distributed under GPL-2.0 terms. Qabas was not
included: its licence was not confirmed.

Note: the AyaSpell part contains many inflected forms and some non-words; the core (Arramooz and ArabicLT) is about
31,000 words. Review before public release.

## The public word list (apps/web/public/dictionary.txt)

- 276,214 words, one per line, sorted, no duplicates, Arabic letters only. `dictionary.test.ts` checks these properties.
- It is built from the sources above under the same normalisation. The build script and `arabic-words.txt` were not
  kept in the repo, so the list cannot yet be regenerated or audited from here (ARCH-030, open). The owner needs to
  supply the source file and the script, or a documented source reference, before public release.
