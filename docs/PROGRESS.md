# Pingo progress

Last updated: 26 Dec 2026 (design token fixes, the dark-mode shadow edge and the card padding, deployed; see the last section)

## Live (pingoapp.me)
- Live now (26 Dec 2026): release `2e6be6f` from main, deployed by a manual run of the deploy workflow (run 51860906156).
  `/api/health` reports `d1` and `room` ok.
- Web: Cloudflare Pages project `pingo-web`, production branch `production`.
- Server: Worker `pingo-server` with the `Room` Durable Object and D1 `pingo-db`. Routes `pingoapp.me/api/*` and `/ws/*` go to the Worker.
- Google sign-in is configured (client ID and secret set as Worker secrets; `PUBLIC_ORIGIN` = https://pingoapp.me).
- Live versions (1 Dec): Worker `9aaaffd0` (from main `b8847e7`); Pages `aa1361be` (from main `ad8bb08`; the web code is unchanged since).
- D1 migration `0007_saved_game_players` is applied to the remote database (the saved-game players table).
- Login rate limit is live (5 failed attempts per username or IP in 15 minutes, counted before the password is checked).
  The owner can unlock a locked username with the admin PIN (`POST /api/admin/unlock`; the `ADMIN_PIN` Worker secret is set).

## Milestones
- Milestone −1 (domain): done. pingoapp.me is active; www still needs redirecting to the root.
- Milestone 0 (setup): accepted. Not done: Playwright, lint and format config.
- Milestone 1 (platform): partly done. Done: TV host screen with code and QR, phone join, seats kept on reconnect, reconnect and heartbeat,
  kick, Arabic and English, rooms expire after 12 hours idle, accounts and sign-in, saved games per player, signed-in user shown in the top bar.
  Not done: phones-only and pass-and-play modes, saved setups, remote-friends TV view.
- Playwright browser suite: 41 tests, all pass on 25 Dec 2026 (run `pnpm test:browser`; local only).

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

## Security and architecture review (1 Dec)
- An app-assurance review ran across the eight areas (security, QA, business, performance, accessibility and i18n, API and data
  operations, architecture, scanner). Its findings are kept in the local run folder, not in this repo.
- Fixed and deployed: the TV host role and the seat-takeover path; guests joining by QR or link; the login rate limit (counted
  before the password is checked); the owner's unlock; deleting an account now clears its sign-in counter and removes it from the
  rooms it joined; the game registry (one adapter per game; room.ts from 531 to 299 lines); finished games are written once and
  marked finished only after the write; Al-Dakheel and human-narrated Mafia games are now saved; the Letters word check uses a
  sorted list searched in place (local cold start from 1.4–1.9 s to 5–108 ms; live Worker startup 14–35 ms).
- Also fixed and deployed (later on 1 Dec): the SEC-003 login race (attempts are counted before the password is checked);
  a socket that has not joined gets no game view (ARCH-004); saved-game players are in their own table, not searched as JSON
  (ARCH-006). The owner's unlock counts PIN attempts the same way.
- Fixed on `main`, not yet deployed: none.
- Partly done: account ids still appear in the lobby and in game views; a game in progress keeps a deleted player's id until it
  ends; the landing copy about deleting data needs updating; the entry bundle is 253 KB gzipped against a 170 KB target.
- Open: seen-question keys that use display text (ARCH-007); the seen-history growth (ARCH-008, to measure); the web screen split
  (ARCH-009); several hygiene items (ARCH-010 to ARCH-014). A player who joins a game after it started can still get that game's
  own host-view fallback (Al-Dakheel does this). The CI workflow is added but has not run (the repository has no git remote).
- Operations still missing: a staging environment, a rollback drill, backups and restore, and monitoring and alerts.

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
- 25 Dec 2026, main `766aa26`, run locally: server 68 files and 364 tests, web 30 files and 190 tests, Playwright 41 of 41
  (Chromium). All pass. CI passed on every PR merged that day.
- All packages pass: engine 22, shared 6, games (mafia 50, board quiz 13, secret Hitler 22, seen Jeem 22, Scale 7, One Hint 7, and the rest), server 9.
- End-to-end socket scripts in `tests/e2e` (7 scripts) pass against a local server, with each simulated player signed in as its own test account. They run locally only; live checks need Playwright.

## Accessibility and Arabic (app-assurance run 20261201-0145, 8 Dec 2026)
- PR #135 (merged 8 Dec 2026): 25 of 28 findings fixed. Scale markers follow RTL, contrast tokens, plural forms, 48 px phone controls,
  TV text at 20 px, named icon buttons and inputs, keyboard drawing route, live status, seat menu focus, skip link, page
  titles, landing list at 16 games, Arabic-Indic numerals, singular Arabic address in the table.
- Accepted exception: A11Y-007 (Letters squares stay 26 px, named, scroll sideways; not the 48 px target; owner decision 8 Dec)
- Open: , A11Y-025 (numerals audit partial), A11Y-026
  (dialect and MSA still mixed). Owner review: Scale and One Hint landing descriptions are new copy.
- Install: a trust exception for undici@5.29.0 is committed with its sign-off (pnpm-workspace.yaml). Amplitude packages
  clear the 7-day release-age rule on 9 Dec 2026, 19:46 UTC; the browser suite runs after that.
- Not verified: screen readers on real devices; Letters board at 390 px in RTL (need a device).
- Browser suite: passed in CI on PR #135 (run 48133551322 and its re-run).

## Known issues
- The top bar may crowd on narrow phones (name, sign-out, status, language toggle).
- Repeat rules are "seen by any logged-in player in the room" (stricter than per-phone tracking).

## Next
- Playwright (`pnpm test:browser`, local only): 41 tests pass. Add more games as they are built.
- Phone join bug (since sign-in): phones could not see themselves in the lobby. Fixed and deployed 28 Nov.
- Owner playtests on real phones (The Scale, One Hint, no-repeat rules, Letters, board quiz, Answer Right).
- Owner review of flagged facts; Secret Hitler and board game rule notes; flags licence; logo approach.
- Remaining games (auction, Codenames-style, Telestrations-style, Jackbox-style), admin PIN, phones-only and pass-and-play modes, saved setups,
  www redirect.
- Security and architecture follow-ups (see the section above), starting with the hidden-information routing and the account ids.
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
- Responsive layout for every screen, done properly: the phone, TV and host screens, the landing and sign-in pages, and each game screen
  should adapt to phone, tablet and TV widths, in both RTL and LTR. Check each screen at each width with break-ui before calling it done.

## Known-good versions (OPS-002)

Recorded before each deploy, so a rollback knows where to go. Latest, 3 Dec 2026:

- Worker `pingo-server`: version `27ada243-e793-4245-8a2d-87f034f30952` (migration 0012 applied before it).
- Pages `pingo-web` (production): deployment `743ec4c5` (ARCH-022).

## Scheduled: Wrangler 4 upgrade retry (due 11 Dec 2026)

- **What:** retry the `wrangler` 4 upgrade in `apps/server` (currently 3.x). Dev tooling only; it clears most of the High dependency advisories.
- **Why it waited:** on 4 Dec, pnpm added a `minimumReleaseAgeExclude` list for `wrangler@4.171.0` and a beta of miniflare, both published on 3 Dec. The owner chose to wait a week rather than accept the exception.
- **When:** 11 Dec 2026, 07:00 UTC (09:00 Asia/Amman). Scheduled task: `pingo-wrangler4-retry` (https://claude.ai/code/routines/trig_01Jvnn5MsdMgu44qDFzRrQGd).
- **What the scheduled run does:** bumps the dependency and reinstalls. If pnpm still needs an exception, it stops and reports. Otherwise it runs the tests and the dry-run deploy, then opens a PR. It does not merge or deploy.
- **Next step for a person:** read the scheduled run's report. If there is a PR, review it and say "merge it". If it stopped, decide between waiting longer and accepting the exception.

## Scheduled: phone check of the game-state cards (9 Dec 2026)

- **What:** the old Pingo artwork is replaced by the new Pingo states on the game-state cards and the Board quiz and Answer Right
  category faces (PR #104, merged 6 Dec 2026, deployed). The live site's home page was checked on a phone. The game cards were not,
  because they only show during a game.
- **Why it waited:** `pnpm install --frozen-lockfile` fails on `main`. The policy rejects Amplitude packages published within the
  7-day minimum release age, and it flags an undici trust downgrade. Relaxing the policy was not done without the owner's go-ahead.
  The Amplitude packages clear the age window around 9 Dec.
- **When:** 9 Dec 2026, 07:00 UTC (09:00 Asia/Amman). Scheduled task: `Pingo: check lockfile policy, then local phone check of game cards`
  (https://claude.ai/code/routines/trig_01FAQNRNnsf94z2m1GmQRzgG).
- **What the scheduled run does:** runs `pnpm install --frozen-lockfile` on `main`. If that fails, it stops and reports the rejected
  packages. If it passes, it runs a throwaway Playwright check at 390×844 (host plus four phones, charades): screenshots of the actor's
  card and a waiting phone, with a description of each. It changes no policy, lockfile or code, and does not merge, deploy, or touch
  the live site.
- **Next step for a person:** ask for "the phone check report" after 9 Dec. If the install still fails, decide between waiting longer
  and allowing an exception for those packages. If the check passes, review the screenshots and report any cut-off or wrong text.

## Session: API, data and DevOps assurance, finished (6 Dec 2026)

- **Merged and deployed:** PR #107 (merge commit `30bdefc`) brings OPS-001, 005, 006, 007 and 011 onto `main`. The production
  deploy ran from the merge. The live `/api/health` reports release `30bdefc` and protocol 2.
- **Protocol refusal (OPS-005):** a page older than the server is refused by the room with close code 4426. The page reloads once
  and then shows "Reload the page to keep playing" instead of retrying. The browser test `tests/browser/protocol-reload.spec.mjs`
  checks this. Checked on the live site on 6 Dec 2026 (release `3d26560`): a real socket with protocol 3 is closed with 4426
  `reload_required`, and protocol 2 stays open. The page reloads once and then shows the notice. The browser check ran without
  registering an account, so nothing was written to production.
- **Export (OPS-001):** `export.yml` keeps the artifact for 90 days, merged in PR #107. The scheduled run of 6 Dec 2026 produced
  its artifact (the 7-day run from that date is still stored; runs after PR #107 keep 90 days).
- **Restore drill (OPS-001):** the Time Travel drill on staging passed on 4 Dec 2026. On 6 Dec 2026 the 6 Dec export was restored
  into a fresh local D1 database: all tables present, migrations through 0014 present, restore about 4 seconds including the
  wrangler start. The export holds personal data, so the scratch copy was deleted afterwards. Nothing on Cloudflare changed.
- **Unused tables (OPS-008):** migrations 0009 and 0013 are applied on the live database (`d1 migrations list` reports nothing
  pending; the table list has none of the dropped tables). No row counts are needed.
- **CI:** the `ci` check passed on PR #107. It is advisory, not a required check, by owner decision (6 Dec 2026).
- **Uptime:** the existing `uptime.yml` stays. An external monitor (UptimeRobot) is not added, by owner decision (6 Dec 2026).
- **Old branches:** deleted on origin on 6 Dec 2026 (owner decision): `assurance-fixes/2026-12-01-api-data-devops` (local only) and `assurance-fixes/2026-12-01-ops-fixes`. Their work is on main via PRs #107 and #108. The branch `fixes/assurance-2026-12-01` is not from this session and was not touched.
- **Also merged on 6 Dec 2026:** PR #108 (the 28 QA account tests, run on main's rules; deployed as `aad49c7`). PR #109 fixes QA-004: Google sign-in creates no account when the userinfo reply has no id.

## Session: health check, dependencies and skill rules (8 to 12 Dec 2026)

- **Live now:** release `631893c`, protocol 2. `/api/health` checks D1 and a Room and reports `checks: { d1, room }`
  (OPS-012, PR #169). Deployed by a manual run of the deploy workflow on 12 Dec 2026; the workflow succeeded.
- **Deploy:** manual only (workflow_dispatch), with the `production` environment's required reviewer. A merge to main does not deploy.
- **Dependencies:** Wrangler 4 is on main (PR #167, `wrangler` 4.171.0). `pnpm audit` reports 0 advisories on main (12 Dec 2026).
  The 52 scanner records and SEC-009 are closed on that evidence. Open for later: `@cloudflare/workers-types` does not match
  wrangler 4.171 (a peer-dependency warning; the type check passes).
- **Merged on 12 Dec 2026:** PR #124 (a to-do item in this file: responsive layout for every screen, RTL and LTR, checked with
  break-ui), PR #126 (CLAUDE.md: humanizer for all written text), PR #112 (CLAUDE.md: when to use each installed skill and plugin),
  PR #106 (browser measurement of TV renders per buzz; PERF-014 closed: one buzz gives one TV commit).
- **Merged earlier this stretch:** PR #99 (countdowns re-render once a second), PR #100 (protocol 2: one `room` message per update,
  so the TV renders once per action), PR #101 (the seen-jeem question bank loads on first use).
- **Open:** the responsive-layout item above. ARCH-018 stays deferred until the editor work starts (owner decision, 3 Dec).
  ARCH-026 is deferred (owner decision, 8 Dec).
- **Branch housekeeping:** the old backup branches on origin were deleted on owner request (12 Dec): the run branch
  `assurance-fixes/20261201-0145`, `assurance-fixes/20261201-0145-perf`, `-sec013-deps-ops018`, `-w2`, and `assurance-fixes/sec-wave1`.
  Local copies remain. The scratchpad worktree `redesign-20261205` and the untracked `design/` folder were left alone.
- **Housekeeping done (12 Dec):** the local-only commit `42c8119` (the first try at the health check) is gone. Its reflog entries
  were expired and the repository was pruned. The real change is on main via PR #169. Three local backup tags keep work that is not
  on main: `backup/f8a7806-a11y-i18n-batch`, `backup/2c2a9d1-findings-report` and `backup/f544d6d-hardening-batch`. They are not pushed.

## Session: design token fixes (25 Dec 2026)

- **Merged and live:** PR #247 (`df218ca`), #248 (`db2663b`) and #249 (`729479f`), plus #250 (a fix to the plan's deploy line).
  Deployed on 25 Dec 2026 as release `9eba502`. The plan and approved values are in `pd-work/pingo/plan.md` and
  `pd-work/pingo/tokens.json`.
- **Applied:** darker light-mode team fills for teams 1, 8 and 10 (#9A6A12, #A16207, #0369A1) and a per-team avatar ink
  (`--color-on-team-N`, set through `lib/avatar-style.ts`); `.hint` and `.role` text use `--color-accent-text`; default buttons get a
  2px border-strong edge (a `:where()` rule, so component borders and selected states still win); the reveal card's dashed border is
  visible; the danger button is 48px; tags, chips, field labels, hints and errors are 14px.
- **Already on main:** the Arabic line heights (F7). **Not applied:** the new semantic roles (F9, no screen uses them).
  The dark-mode shadow edge (F11) and the card padding (F10) were decided later (see below).
- **Checks:** design check, web type check, web unit tests (190 after all three PRs), browser suite (41 of 41), CI on each PR.
  Before and after screenshots of the TV lobby and phone lobby with ten worst-case names, light and dark. Every avatar ink reaches
  4.5:1 on its fill, in both modes. The owner approved the new look by merging.
- **#248:** avatar initials kept only the first code point, so an emoji
  such as 👩‍💻 showed half a picture (now `lib/initial.ts`). A name in the other script lost its order when it ended in punctuation
  ("Jo :)" in an Arabic sentence showed as "): Jo"); `fmt()` now isolates such names. An Arabic name in an English sentence with
  no punctuation at its edges was always fine.
- **#249:** six games (Seen Jeem, Board quiz, The Scale, Five right, Fill the
  list, and the shared score chip) coloured team names with the team fill, which was 3.01 to 4.42:1 on the page for seven teams in
  light mode. Text now uses `--color-team-N-text` through `lib/team-colour.ts` (4.52:1 or more for all ten). Fill the list's claimed
  slots use the per-team ink on their fill. Dark mode does not change.
- **Also on 25 Dec 2026:** #252 dropped the unused Flutter and Figma token exports. #253 pins pnpm 10.34.9 in `package.json`
  (`packageManager`), the version CI uses; a newer pnpm switches to it by itself. On a machine whose `node_modules` was built by
  pnpm 12, the first install rebuilds it once; without a terminal, run `pnpm install --config.confirm-modules-purge=false`.
- **Housekeeping (25 Dec 2026):** the untracked `floor-plan/` folder (two SVG floor plans, never in git) moved out of the repo to
  `~/Documents/floor-plan`. The 36 untracked " 2" copies that a file-sync tool had made (for example `design-tokens 2.json` and
  `tests/browser/*.spec 2.mjs`) were deleted. Each was identical to its original, an empty folder, an older version already in git,
  or stale output. They may come back if a sync tool covers this folder. The merged PR branches (#247 to #254) were deleted on
  GitHub, and the scratch worktrees were removed.
- **Dark-mode shadow edge (F11), merged and live 25 Dec 2026:** #256 (`8eb4f28`), deployed as release `7a7ce95`. The hard shadow under buttons used the
  dark page colour, so in dark mode it disappeared. Dark mode now sets its own `--shadow-hard`, `0 4px 0 #4A4A4A`
  (`shadow.hardDark`, the dark border grey): 1.92:1 on the page and 1.62:1 on a card. Light mode is unchanged. A contrast test
  keeps it at 1.5:1 or more. Checks: web unit tests 191, browser suite 41 of 41, CI. The live stylesheet
  has the light value once and the dark value in both dark blocks.
- **Card padding (F10), merged and live 26 Dec 2026:** #259 (`069767e`), deployed as release `2e6be6f`. Cards and default buttons take their padding
  from `--space-5` (24px; cards were 20px and buttons 22px). The seat sheet keeps 16px (`--space-4`): at 24px its Kick button
  wrapped for 20-character names on 320 and 360px phones. Measured in English and Arabic, no seat-sheet label wraps more than
  before. `spacing.test.ts` checks the three rules. Checks: web unit tests 195, browser suite 41 of 41, CI. No design decisions
  are left in `pd-work/pingo/plan.md`. The live stylesheet has the new card, button and seat-sheet rules.
