# Word list sources and the build (ARCH-030)

The live word list is `apps/web/public/dictionary.txt` (276,214 words). It is not rebuilt by this package yet. This file
records how the list relates to its upstream sources, and `scripts/build-dictionary.mjs` builds a **candidate** list from
the pinned Arramooz database. The candidate never replaces the live file: that is a product decision (which words players
may use), and it needs the owner's sign-off.

## Pinned upstream sources

| Source | Licence | Pinned commit | Used by the build |
|---|---|---|---|
| Arramooz (linuxscout/arramooz), `data/arabicdictionary.sqlite` | GPL-2.0 | `b055c5dea51b8a9152e7e66a7ca3b6f713fb187d` | yes: nouns and verbs tables |
| AyaSpell (mohataher/ayaspell), `dict/builddict/arb.dic` | GPL-2.0 (per NOTICE.md) | `824477e59fb9f755ab57cf748782c51045cdbc86` | no: inflected forms need hunspell affix expansion (not built) |
| ArabicLT (mdanok/ArabicLT), `csv/plural.csv`, `synonyms.csv`, `antonyms.csv` | MIT | `67d4200aff2a4402c66466682ef60699606355f6` | no (not built) |

The Arramooz database is checked against the SHA-256 in `scripts/build-dictionary.mjs` before it is read:
`ba315a497d919b684dab687c98b724e6495b68b98685a079a8c6944ef1e9ea49`.

## Running the build

```
node packages/games/letters/scripts/build-dictionary.mjs <out.txt> apps/web/public/dictionary.txt
```

The first argument is the output (required). The optional second argument prints how the candidate overlaps the current list.
The script needs network access to GitHub and Node 22.5 or later (for `node:sqlite`).

## What the comparison shows (3 Dec)

- Candidate (Arramooz only, normalised as NOTICE.md says): **32,941 words**.
- Current list: **276,214 words**.
- In both: **27,483**. Only in the candidate: **5,458**. Only in the current list: **248,731**.

So the current list is mostly words that this build does not produce. The likely source is AyaSpell's inflected forms, which
need hunspell affix expansion. Some of those are not words (for example "ترتيسن" and "صررت"); NOTICE.md already says the
AyaSpell part needs review before public release. The build can't reproduce the current list exactly until the affix
expansion and the original filter are known.

## Decision (owner, 3 Dec): keep the current list

`apps/web/public/dictionary.txt` (276,214 words) is the source of truth for the letters game. Its AyaSpell part is kept as it
is. This build does not reproduce that list, so it is a reference tool only: it writes candidates and never replaces the
live file. The remaining gaps are recorded here: the AyaSpell affix expansion is not built, and the non-words in that part
are not reviewed (NOTICE.md says to review before public release). Changing the list needs a new decision.

## Options considered (not chosen)

1. Keep the current list as the source of truth, documented as above (its AyaSpell part is not reproducible here).
2. Switch to the candidate (about 33,000 words). Players would have far fewer accepted words, a gameplay change.
3. Extend the build with the AyaSpell affix expansion, to reproduce the current size, and review the non-words.
