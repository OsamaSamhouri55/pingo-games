# Remaining work (updated 28 Nov 2026)

Order of work: content first (it fills the boards), then the new games one at a time, then platform items.

## 1. Question content
- Done 28 Nov: capitals batch from Wikidata (192 new questions, reviewed by owner).
- Text categories with no questions yet: coaches, player careers, player numbers, player first names, league names,
  Messi, Ronaldo, 2026 World Cup, El Clásico, Barcelona, Real Madrid, Arab film stories, Champions League,
  riddles, proverbs & riddles, languages & dialects, English letters, World Cup captains.
- Football categories needing more questions: world football, World Cup, 2022 World Cup.
- Clue questions (which country, which city, guess the player) and ordering questions (ranking, timelines).
- Logo badges: 10 original badges are in the bank; more original badges are needed for a full logo category.
- Map outlines: 18 countries have no outline (their codes don't match the map data).
- Review list: every fact marked `review` in the pack files needs the owner's check.

## 2. Board and quiz games
- Board game (جاوب بالرقم): play a full round on the live site; fix the "one number left" report if it recurs.
- Answer Right (جاوب صح): play a full game with real phones.
- No-repeat rules (28 Nov): word games, five right, fill the list, Al-Dakheel, board quiz, Answer Right. Server deployed; test on phones.
- Capitals batch and the new web build are not yet deployed to pingoapp.me (needs the owner's go-ahead).

## 3. New games (each: rules, engine, tests, screens, deploy)
- [done, live-checked] ارسم وخمّن (drawing game).
- حروف (Scrabble-style): needs a licensed Arabic word list first.
- [done] مثّل (charades), أنا مين (who am I).
- سلسلة الكلمات (word chain) and خمسة صح (five right).
- المزاد (auction): teams bid for the right to answer.
- [built 28 Nov, not deployed] المقياس (The Scale), the first original game: a secret target on a line between two words; the giver gives a clue and both teams place a marker. Engine, room wiring, TV and phone screens, 7 tests.
- Batch 5 questions (67 new, 28 Nov): riddles, proverbs, languages, Arab film, World Cup, Champions League, coaches, careers, numbers, leagues, captains, Messi, Ronaldo, El Clásico, Barcelona, Real Madrid. Owner review needed (facts marked review).
- Original versions (own names and mechanics, no copied rules): a secret-word team game
  (Codenames-style), a guess-the-number-on-a-scale game (Wavelength-style), a one-clue co-op game
  (Just One-style), a drawing-telephone game (Telestrations-style), and a party-games lobby with mini-games (Jackbox-style).

## 4. Platform (Milestone 1 and later)
- [done 28 Nov] Login rate limit (5 failed sign-ins per username or IP in 15 minutes), live.
- [done 28 Nov] Google sign-in: client ID and secret stored; pingoapp.me/api and /ws routed to the Worker.
- Admin page with PIN (edit words, questions, badges).
- Phones-only and pass-and-play modes.
- Saved setups ("our rules") and a game history.
- TV view tab on phones for remote friends; joining a game in progress.
- Automated browser tests (Playwright) and lint/format.
- Redirect www.pingoapp.me to pingoapp.me.
- Git: initialise the repository and commit in small steps.
- Refresh docs/PROGRESS.md and README.md.

## 4b. Host game picker, game covers and button system (added 28 Nov 2026)
Full plan: [plans/host-picker.md](plans/host-picker.md). Design sources in `Pingo App Game Assets`: `covers/` (14 SVGs), `covers-sheet.png`, `picker.png`.
- Picker as a grid of game cards with covers (State A); choosing a game hides the grid and shows only that game's settings,
  validation line, Start and "Change game" (State B). Settings kept per game.
- One button system for the whole app (primary, secondary, selected, ghost, disabled, icon), starting with the top bar.
- New tokens if needed: `onSurface`, `disabledBg`, `disabledText` (light and dark).
- Tests: picker state machine, card component, visual at 1280 px, button audit, top bar, axe, i18n.
- Missing from the folder: `host/picker.html` (the plan's source for markup and CSS values) and `host/covers.zip`; only `picker.png` exists.
- Owner decisions open (plan section 8):
  - The plan removes "Answer by number" (board quiz), "The Scale", "One Hint" and "Draw & guess" from the picker unless added to the spec.
    The Scale and One Hint are built and live; Board quiz and Drawing are in the plan's own list of 14 games under other names.
  - The plan renames Secret Hitler to "Secret Cabinet"; the owner decided on 28 Nov to keep "Secret Hitler". Needs a final call.
  - Hide the judge row when a game has only one judge option.


- New name for the game currently called جاوب صح (already decided: keep the current name).
- Logos: confirm the made-up badge approach.
- Flags licence: the flags folder has no licence file; confirm before publishing.
- Secret Hitler and board game: confirm the rules choices in their RULES notes.
