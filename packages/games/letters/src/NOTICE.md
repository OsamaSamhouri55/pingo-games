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
