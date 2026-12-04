# Pingo progress

Last updated: 1 Dec 2026 (accessibility fixes, see below)

## Live (pingoapp.me)
- Web: Cloudflare Pages project `pingo-web`, production branch `production`.
- Server: Worker `pingo-server` with the `Room` Durable Object and D1 `pingo-db`. Routes `pingoapp.me/api/*` and `/ws/*` go to the Worker.
- Google sign-in is configured (client ID and secret set as Worker secrets; `PUBLIC_ORIGIN` = https://pingoapp.me).
- Login rate limit is live (5 failed attempts per username or IP in 15 minutes).

## Milestones
- Milestone −1 (domain): done. pingoapp.me is active; www still needs redirecting to the root.
- Milestone 0 (setup): accepted. Not done: Playwright, lint and format config.
- Milestone 1 (platform): partly done. Done: TV host screen with code and QR, phone join, seats kept on reconnect, reconnect and heartbeat,
  kick, Arabic and English, rooms expire after 12 hours idle, accounts and sign-in, saved games per player, signed-in user shown in the top bar.
  Not done: admin PIN, phones-only and pass-and-play modes, saved setups, remote-friends TV view, Playwright tests.

## Design plan (M0–M8, from the Pingo App Game Assets folder)
- M0–M4 done. M5 (game screens): Mafia, Al-Dakheel, Fill the list, Charades, Who am I, Drawing, Word chain, Five right, Letters and
  Secret Hitler redesigned (29 Nov). Letters gained tile exchange, a "word not accepted" notice (only that player sees it) and a bingo screen;
  the Letters board is always right to left so Arabic words read correctly in English mode.
- Cipher (شفرة), new original team game: built 29 Nov (engine, server, setup, phone and TV screens, leak tests, browser test).
  Name still needs the trademark check from the rules file before release. Team names are Red and Green.
- Done since: Answer Right and Board quiz category boards (TV and phone), host ± score correction, lifelines Run / Call / ×2 on both
  boards (once per team; TV buttons for Answer Right, TV and phone for Board quiz), the host picker with covers (all 16 games; the
  Arabic view hides English names), final result podium and ranked phone list, saved games keep their standings and open to them,
  one-by-one removal from history with a confirmation step, the join-by-code room-not-found screen, and softer Mafia role toggles.
- Owner decisions (29 Nov): ×2 is used before the cell is picked and doubles that cell (both quiz games); Run and Call are used on the
  question being answered; Answer Right's Call locks the team on turn out so others buzz. Cipher's name is accepted for our own use for
  now (the trademark check is needed only before any public release). The judge row stays. Room expiry copy stays at 12 hours.
- Not built: browser tests for Call and the Board quiz phone lifelines (kept for later), M7 content review (owner), M8 release checks.
- Deployed: server 05dd9ecd (lifelines); web 95088c5e (role toggles). The history and podium changes were deployed earlier.
- Letters premium squares from the design (green corners, red diagonals): owner decided 29 Nov to leave them out. Only the centre double stays.

## Games
- Answer Right (جاوب صح), board quiz (جاوب بالرقم), Letters (حروف), Five right, Fill the list, Al-Dakheel, Charades, Who am I, Drawing,
  Word chain, Secret Hitler, Mafia (human and app narrator): built and tested.
- The Scale (المقياس), the first original game: built, live, not playtested on phones.
- One Hint (تلميح واحد), the second original game: built, live, not playtested on phones.
- No-repeat rules (28 Nov): Answer Right, board quiz, charades, drawing, who am I, five right, fill the list, Al-Dakheel. Seen items are
  stored per logged-in player and excluded from the next game (falls back to a new cycle when the bank runs out). One Hint is also no-repeat.

## Question bank
- Capitals batch from Wikidata (CC0): 192 new questions. Owner reviewed.
- Batch 5 (28 Nov): 67 new questions for riddles, proverbs, languages, Arab film, World Cup, Champions League, coaches, careers, numbers,
  leagues, captains, Messi, Ronaldo, El Clásico, Barcelona, Real Madrid. Facts marked for review still need the owner's check.
- Not yet: English letters, clue categories (which country, which city, guess the player), more original logo badges,
  map outlines for 18 countries.

## Tests
- All packages pass: engine 22, shared 6, games (mafia 50, board quiz 13, secret Hitler 22, seen Jeem 22, Scale 7, One Hint 7, and the rest), server 9.
- End-to-end socket scripts in `tests/e2e` (7 scripts) pass against a local server, with each simulated player signed in as its own test account. They run locally only; live checks need Playwright.

## Accessibility and Arabic (1 Dec 2026, app-assurance run 20261201-0145)
- Fixes on branch assurance-fixes/20261201-0145 (not merged to main): The Scale markers follow RTL; team and accent text and control
  borders pass contrast (new tokens in design-tokens.json: controlBorder, accentText, team-N-text); Arabic count nouns use the plural form
  for each count (countOf, six CLDR forms); phone controls at 48 px; TV chips and labels at 20 px; judge and wager buttons, game inputs,
  cipher cards and Letters squares have names; drawing has a keyboard route; settings groups and the podium read in order.
- Still open: 10 items in App.tsx (language switch names, sign-in labels, page titles, skip link, seat menu live regions, lobby kick names)
  wait for an unrelated uncommitted change in App.tsx; 4 items need an owner decision (landing copy outside the string table, digit
  policy, Arabic register, typography).
- Not verified: screen readers on real devices; Letters board at 390 px in RTL (needs a running game); design-owner sign-off on the token change.

## Known issues
- The top bar may crowd on narrow phones (name, sign-out, status, language toggle).
- Repeat rules are "seen by any logged-in player in the room" (stricter than per-phone tracking).

## Next
- Playwright (`pnpm test:browser`, local only): sign-in name and sign-out; One Hint happy path (host + 3 phones); The Scale happy path. All pass. More games to add.
- Phone join bug (since sign-in): phones could not see themselves in the lobby. Fixed and deployed 28 Nov.
- Owner playtests on real phones (The Scale, One Hint, no-repeat rules, Letters, board quiz, Answer Right).
- Owner review of flagged facts; Secret Hitler and board game rule notes; flags licence; logo approach.
- Remaining games (auction, Codenames-style, Telestrations-style, Jackbox-style), admin PIN, phones-only and pass-and-play modes, saved setups,
  www redirect.
- Source code is on GitHub (private repo `pingo-games`, `main` pushed 4 Dec). Other branches stay local. Branch protection on `main`
  (block force pushes and deletion) is not set yet.
- UTM tracking: record where a user opened the app (utm_source, utm_medium, utm_campaign and the referrer), and send these to Amplitude
  as user or event properties.
- Metabase: connect it to a read replica of the database so the data can be analysed without touching the live database.
- Analytics choice: decide between Google Analytics and Firebase (Amplitude is already in use for product events).
- SEO: page titles and descriptions for each public page (Arabic and English), a sitemap, robots.txt, canonical links, and Open Graph
  and Twitter card images for link previews.
- AEO and GEO (answer and generative engine optimisation): clear, factual copy on the landing page and a short FAQ, so AI assistants and
  answer engines can quote Pingo accurately. Structured data (JSON-LD for the site and the games) and a note on what AI crawlers may read.
