# Pingo progress

Last updated: 26 Dec 2026 (the TV lobby and every game's settings in a narrow window, and Pingo's bubble on the dark TV,
deployed as release `f03a77a`; see the last section)

## Live (pingoapp.me)
- Live now (26 Dec 2026): release `f03a77a` from main, deployed by a manual run of the deploy workflow (run 52007049385).
  `/api/health` reports `d1` and `room` ok.
- Web: Cloudflare Pages project `pingo-web`, production branch `production`.
- Server: Worker `pingo-server` with the `Room` Durable Object and D1 `pingo-db`. Routes `pingoapp.me/api/*` and `/ws/*` go to the Worker.
- Google sign-in is configured (client ID and secret set as Worker secrets; `PUBLIC_ORIGIN` = https://pingoapp.me).
- D1 migration `0007_saved_game_players` is applied to the remote database (the saved-game players table).
- Login rate limit is live (5 failed attempts per username or IP in 15 minutes, counted before the password is checked).
  The owner can unlock a locked username with the admin PIN (`POST /api/admin/unlock`; the `ADMIN_PIN` Worker secret is set).

## Milestones
- Milestone −1 (domain): done. pingoapp.me is active; www still needs redirecting to the root.
- Milestone 0 (setup): accepted. Not done: Playwright, lint and format config.
- Milestone 1 (platform): partly done. Done: TV host screen with code and QR, phone join, seats kept on reconnect, reconnect and heartbeat,
  kick, Arabic and English, rooms expire after 12 hours idle, accounts and sign-in, saved games per player, signed-in user shown in the top bar.
  Not done: phones-only and pass-and-play modes, saved setups, remote-friends TV view.
- Playwright browser suite: 41 tests, all pass on 26 Dec 2026 (run `pnpm test:browser`; local only).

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
- Re-checked on 26 Dec 2026 against `main` (`5adff43`) and the run of 8 Dec (`.assurance/20261208-2338`, local only): 187 findings
  fixed, 39 false positives, 22 accepted, none open. The items this section used to list as partly done or open are closed:
  - Account ids no longer reach the lobby or game views (ARCH-017, QA-014; `seat-ids.test.ts` passes).
  - Deleting an account during a game removes the player from it (OPS-008; `forget-user.test.ts` passes).
  - The landing FAQ already explains what deleting your data removes.
  - Entry bundle: `/` and `/start` load one script of 128.6 KB gzipped, under the 170 KB budget (measured with `vite preview`).
  - ARCH-007, 008, 009 and 011 to 014 are fixed. ARCH-010 (unused tables from migration 0001) is accepted.
  - A player who joins after the start gets no host view in any of the 16 games. PR #262 (merged) adds the tests that prove it.
  - Operations: staging and the rollback notes (OPS-002), backups and the restore drill (OPS-001, OPS-004), and server logs
    (OPS-011) are done. Alerting beyond the uptime check (OPS-029) and a migration gate (OPS-025) are accepted.
- Reopened on 26 Dec 2026: OPS-030 was only partly fixed. With consent, Amplitude still got room codes from page views, page
  titles and the room check request. PR #265 (live 26 Dec) removes them from every event.
- CI runs on every PR. The ruleset on `main` blocks deletion and force pushes and requires the `ci` and `secrets` checks.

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
- 26 Dec 2026, PR #277's final commit (the tree merged as `f03a77a`, with #276 under it), `pnpm run ci` run locally: design
  check, type checks, web build, server 69 files and 384 tests, web 34 files and 242 tests, every game package, Playwright 48 of
  48 (Chromium). All pass. CI passed on the same commit.
- 26 Dec 2026, PR #272's final commit (the tree merged as `f859ae2`), `pnpm run ci` run locally: design check, type checks,
  web build, server 69 files and 384 tests, web 34 files and 240 tests, every game package, Playwright 47 of 47 (Chromium).
  All pass. CI passed on the same commit.
- 26 Dec 2026, PR #270's final commit (the tree merged as `838663c`), `pnpm run ci` run locally: design check, type checks,
  web build, server 69 files and 384 tests, web 33 files and 228 tests, every game package, Playwright 43 of 43 (Chromium).
  All pass. CI passed on the same commit.
- 26 Dec 2026, main with #262 to #267 (the tree merged as `969d02d`), run locally: server 69 files and 384 tests, web 32 files and
  219 tests, Playwright 42 of 42 (Chromium). All pass. CI passed on each PR's final commit.
- 25 Dec 2026, main `766aa26`, run locally: server 68 files and 364 tests, web 30 files and 190 tests, Playwright 41 of 41
  (Chromium). All pass. CI passed on every PR merged that day.
- All packages pass: engine 22, shared 6, games (mafia 50, board quiz 13, secret Hitler 22, seen Jeem 22, Scale 7, One Hint 7, and the rest), server 9.
- End-to-end socket scripts in `tests/e2e` (7 scripts) pass against a local server, with each simulated player signed in as its own test account. They run locally only; live checks need Playwright.

## Accessibility and Arabic (app-assurance run 20261201-0145, 8 Dec 2026)
- PR #135 (merged 8 Dec 2026): 25 of 28 findings fixed. Scale markers follow RTL, contrast tokens, plural forms, 48 px phone controls,
  TV text at 20 px, named icon buttons and inputs, keyboard drawing route, live status, seat menu focus, skip link, page
  titles, landing list at 16 games, Arabic-Indic numerals, singular Arabic address in the table.
- Accepted exception: A11Y-007 (Letters squares stay 26 px, named, scroll sideways; not the 48 px target; owner decision 8 Dec)
- A11Y-025 (numerals) is fixed in the 8 Dec run. A11Y-026 (register) is marked fixed there, but the Letters strings still mix
  the two: dialect in `ltRule`, `ltRuleFree` and `ltDictionary` ("حط الحروف… لازم تكون"), Modern Standard Arabic in `ltTapHint`
  and `ltExchangePick` ("اختر حرفاً… اضغط"). The owner picks one register; then the five strings change together.
- A11Y-026 side effect, found 26 Dec: replacing "لسا" with "ليس بعد" inside words broke "وجلسات الدخول" into "وجليس بعدت الدخول"
  in two strings. PR #263 (merged) fixes them and adds a test that no Arabic word contains "ليس بعد".
- Owner review: Scale and One Hint landing descriptions are new copy.
- Install: a trust exception for undici@5.29.0 is committed with its sign-off (pnpm-workspace.yaml). `pnpm install
  --frozen-lockfile` passes on main.
- Letters board at 390 px in RTL, checked in Chromium's phone emulation on 26 Dec: the page is 390 px wide, and the board shows
  350 px of its 408 px, so about two columns sit behind a sideways scroll. Since #270 the side that hides squares fades out
  (see the last section). Squares are 26 px with
  Arabic names ("صف ١، عمود ١: فارغة"), and placing a tile works.
- Not verified on real devices: screen readers, the Letters board, and the game-state cards during a game.
- Browser suite: passed in CI on PR #135 (run 48133551322 and its re-run).

## Known issues
- Every page head, the room pages included, carries the landing page's Arabic description and FAQ data. That is probably not
  what #267 meant.
- Repeat rules are "seen by any logged-in player in the room" (stricter than per-phone tracking).
- Events already in Amplitude may hold room codes, and players who arrived through a campaign link may have "EMPTY" as their
  first campaign (set-once values can't be corrected). Both stopped when #265 and #266 went live on 26 Dec.
- Seen Jeem's settings show the note "The timer is a guide only" in the in-game hint style (`.sj-hint`): very large, widely
  spaced letters, set left to right. In Arabic that puts the full stop at the wrong end of the sentence.

## Next
- Playwright (`pnpm test:browser`, local only): 48 tests pass. Add more games as they are built.
- Phone join bug (since sign-in): phones could not see themselves in the lobby. Fixed and deployed 28 Nov.
- Owner playtests on real phones (The Scale, One Hint, no-repeat rules, Letters, board quiz, Answer Right).
- Owner review of flagged facts; Secret Hitler and board game rule notes; flags licence; logo approach.
- Remaining games (auction, Codenames-style, Telestrations-style, Jackbox-style), admin PIN, phones-only and pass-and-play modes, saved setups,
  www redirect (a redirect rule in the Cloudflare dashboard).
- Security and architecture: nothing open after the 26 Dec re-check. The analytics half of OPS-030 is fixed in PR #265 (live).
- Source code is on GitHub (public repo `OsamaSamhouri55/pingo-games`). The ruleset on `main` is set (see the security section).
- UTM tracking: done in PR #266 (live). The tags in the link a player opened and the referring site's domain go to Amplitude as
  user properties, with `initial_*` set once.
- Metabase: blocked by the free-tier rule. Metabase needs its own server, which Cloudflare's free features can't host, and D1 has
  no read replica or direct database connection. Owner decision: drop it, or name a free way to run it.
- Analytics choice: decide between Google Analytics and Firebase (Amplitude is already in use for product events). Owner decision.
- SEO: PR #267 (live) gives each public page its own title, description, canonical address, hreflang links and Open Graph tags. The
  sitemap and robots.txt were already there. Left for the owner: an Open Graph image, which needs artwork.
- AEO and GEO: the landing copy and FAQ exist, and PR #267 adds JSON-LD for the app and the FAQ. Left: structured data per game,
  and the owner's decision on what AI crawlers may read (robots.txt).
- Responsive layout for every screen, done properly: the phone, TV and host screens, the landing and sign-in pages, and each game screen
  should adapt to phone, tablet and TV widths, in both RTL and LTR. Check each screen at each width with break-ui before calling it done.

## Known-good versions (OPS-002)

Recorded at each deploy, so a rollback knows where to go. Latest, 26 Dec 2026 (release `f03a77a`, from the deploy run's log):

- Worker `pingo-server`: version `f459a00f-d124-4469-8afa-39a7990efa33`.
- Pages `pingo-web` (production): deployment `6a89061d` (https://6a89061d.pingo-web.pages.dev).
- The release before it, `f859ae2` (26 Dec 2026, run 51995803172), to roll back to if `f03a77a` misbehaves: Worker
  `fedd4021-ad66-4677-9ad8-74b8aea198a4`, Pages `22d70425`.
- Earlier, 3 Dec 2026: Worker `27ada243-e793-4245-8a2d-87f034f30952`, Pages `743ec4c5`. The versions in between are not
  recorded here; each deploy run's log has them.

## Done: the scheduled checks of 9 and 11 Dec 2026

- Wrangler 4: on main since 12 Dec (PR #167, `wrangler` 4.171.0).
- The lockfile installs on main since the Amplitude packages cleared the 7-day age rule on 9 Dec. The game-state cards (PR #104)
  still need a look on a real phone during a game; see "Not verified" in the accessibility section.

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

## Session: security re-check, analytics and SEO (26 Dec 2026)

- **Merged on 26 Dec 2026, in this order:**
  - #262 (`fe6a285`): tests that a player who joins after the start gets no host view, in all 16 games and through a real room.
  - #263 (`cbdd584`): the two Arabic strings broken by the A11Y-026 replacement ("وجلسات الدخول"), with a test.
  - #264 (`45e9fa3`): small UI fixes. The TV game picker is no longer a card inside a card. Buttons get 8 px of padding above and
    below and a 1.3 line height, so two-line labels have room. The delete-data card stacks its buttons, so "احذف نهائيًا" fits
    at 320 px. A new browser test plays a full Al-Dakheel round in Arabic.
  - #265 (`471be5e`): room codes removed from every Amplitude event (OPS-030).
  - #266 (`2eec116`): UTM tracking. The privacy page says what is recorded and is dated 26 Dec 2026.
  - #267 (`969d02d`): each public page gets its own head: title, description, canonical address, hreflang, Open Graph and JSON-LD.
- Each branch was rebased onto `main` before merging, its change compared with the tested one, and CI passed on the final commit.
  #267's rebase had one conflict in `privacy.tsx` (the shared title and lead next to #266's new date); both were kept.
- **Deployed 26 Dec 2026** as release `017e3d6` (main with #262 to #268), by a manual run of the deploy workflow (run
  51874808957); every step passed. Checked on the live site: `/api/health` reports the release with `d1` and `room` ok; `/`,
  `/en`, `/privacy` and `/en/privacy` each have their own title, canonical address and `lang`/`dir`, and the landing pages carry
  their JSON-LD; `/en/` redirects to `/en`; the live script has the room-code filter with attribution and URL enrichment off; the
  privacy page shows the 26 December date and the campaign-tag line; "وجلسات الدخول" is fixed; buttons have the new padding.
- **Owner decisions waiting:** the Letters register (A11Y-026); Google Analytics or Firebase; Metabase (blocked by the free-tier
  rule); an Open Graph image; rules for AI crawlers; which game to build next; how far the admin PIN page goes; phones-only and
  pass-and-play modes.
- **Needs the owner or a device:** playtests on real phones, the review of flagged facts and rule notes, screen readers and the
  Letters board on real phones, and the www redirect (a Cloudflare dashboard rule).
- **Responsive pass:** done so far, the top bar (#272) and the TV lobby with every game's settings (#277); see the last two
  sections. Still to do: the TV layout, the landing page, and the game screens.

## Session: Letters board scroll cue (26 Dec 2026)

- **Merged 26 Dec 2026:** #270 (`838663c`). On a phone narrower than the Letters board (2 of 15 columns hidden at 390 px, 5 at
  320 px), the side that hides squares now fades into the page and the fade follows the scroll. The board runs right to left,
  so the fade is on the left at the start. No fade when the board fits: the TV, a tablet, a phone in landscape.
- **How:** `useScrollEdges` (`apps/web/src/lib/scroll-edges.ts`) sets `data-scroll` on the board; the CSS fades those sides with
  a mask of at most 40 px or 12% of the board. The mask covers nothing, so taps land. A tapped or keyboard-focused square under
  the fade slides clear of it. The fade widths fall back to 0px, so browsers without `@property` (iOS 15) still show it, without
  the easing.
- **Checks:** screenshots before and after at 390 and 320 px, light and dark, Arabic and English; worst cases (a tile placed in the
  faded edge, 200% zoom, landscape); `impeccable detect` found nothing. New tests: `scroll-edges.test.ts` (9) and
  `tests/browser/letters-scroll-cue.spec.mjs`, which fails with the hook, the scroll padding or the fallback removed.
- **Deployed 26 Dec 2026** as release `838663c`, by a manual run of the deploy workflow (run 51880366340); every step passed.
  Checked on the live site: `/api/health` reports the release with `d1` and `room` ok; `/`, `/en` and `/en/privacy` return 200;
  the live stylesheet has the fade rules.
- **Still needs a real phone:** the fade on iPhone Safari and a cheap Android, with the Letters board check already listed above.

## Session: the top bar on phones (26 Dec 2026)

- **Merged 26 Dec 2026:** #272 (`f859ae2`), the first step of the responsive pass.
- **Phones:** the bar is one row, 74 px tall, where it was two rows of about 140 px whose order changed with the width. It has
  the logo, the connection dot, the language switch and an account button. The button opens a small menu with the name, the
  theme ("Dark mode" or "Light mode") and Sign out; Escape or a tap outside closes it. When the bar is under 300 px wide (a
  screen under about 340 px) the logo is Pingo's head only.
- **TV and host laptop (800 px and up):** one row with "Connected", the avatar, "Signed in as ...", Sign out, theme and
  language. The words and the name had been hidden at every width since a rule from 12 Dec (`6530369`) landed outside its
  container query. A long name ends in an ellipsis and the row does not wrap.
- **Connection trouble:** a connection lost for 2 seconds shows "Reconnecting..." on its own row. An out-of-date page shows
  its message at once with a Reload button; before, players saw a grey dot and nothing else (OPS-005).
- **Older iPhones:** the phone bar is the base layout and the wide bar sits in a container query, so a browser without
  container queries (Safari before 16, such as an iPhone SE on iOS 15) gets the phone bar at every width. Its logo turns to
  the head on screens up to 340 px, through a rule only those browsers read.
- **How:** every top bar rule is now in `apps/web/src/styles/topbar.css`. It loads before `index.css`, so top bar rules left in
  `index.css` had been winning over the narrow layout. New strings: `reload`, `themeUseDark`, `themeUseLight`.
- **Checks:** Arabic and English, light and dark, from 280 to 1920 px, with long names; the bar with container queries removed
  (the iOS 15 case); the skip link still lands above the bar; `impeccable detect` found nothing. New tests:
  `apps/web/src/topbar.test.tsx` (12) and `tests/browser/topbar.spec.mjs` (4), which fail on the old bar.
- **Deployed 26 Dec 2026** as release `f859ae2`, by a manual run of the deploy workflow (run 51995803172); every step passed.
  Checked on the live site: `/api/health` reports the release with `d1` and `room` ok, and the live stylesheet has the new
  top bar rules without the old phone block.
- **For the owner to decide:** on a signed-in phone the theme switch takes two taps, since it moved into the account menu; a
  host window under 800 px gets the phone bar; a name starting with "ع" puts that letter on the account button near the "ع" of
  the language switch; in the Arabic bar at 800 to 900 px a Latin-script name is cut at its start (hovering shows it).
- **Still needs a real phone:** the bar on iPhone Safari (iOS 15 if one is around) and a cheap Android.
- **Also merged 26 Dec 2026:** #274 (`7039e03`), tests only. `who-am-i.spec.mjs` had failed now and then: it searched the
  phone's whole page for the player's own card, and the card "قطة" sits inside "نقطة" in the FAQ data of the page head. Three
  cards are also a word of a longer card ("مكتبة" in "أمين مكتبة"), which the phone can show as another player's card. A new
  helper, `pageHasWord` in `tests/browser/helpers.mjs`, searches the page body for whole words; Who am I checks the card boxes
  exactly, and One Hint's guesser check uses the helper too.

## Session: the TV lobby in a narrow window (26 Dec 2026)

- **Merged 26 Dec 2026:** #276 (`21bd76e`) and #277 (`f03a77a`), the second step of the responsive pass.
- **Pingo's bubble on the dark TV (#276):** the bubble is linen in every theme, but its words and border used the theme's text
  colour, which is linen in the dark theme the TV starts in, so the words could not be seen (contrast 1:1). They now use
  `--color-on-accent`, the ink that stays dark. `apps/web/src/contrast.test.ts` checks the words (4.5:1) and the border and
  tail (3:1) in both themes.
- **The TV lobby at 390 px and under (#277):** with 20 players the page had scrolled 222 px sideways at 320 px. The room code
  tiles shrink together (63 by 77 px at 320, the same 72 by 88 px from 360 up), a player chip stops at the row's width with the
  name wrapping inside, and the Sound and Share link buttons are 48 px tall.
- **Every game's settings (#277):** at 320 px the settings of 7 of the 16 games scrolled sideways, with "Change game" and "Start
  game" partly off screen, because the settings column grew to fit its widest row. It now stays as wide as its card, a setting
  row lets its controls drop under the label, and "Change game" moves under the game's name. Word Chain's seconds/minutes
  switch had shrunk to 4 px at 320 px and was cut off at 1280; it now gets its own line. The stepper buttons, the typed value
  and the seconds/minutes segments are 48 px, and the on/off switch is a 48 px tap target with the same track drawn inside it.
- **Long names (#277):** Pingo's greeting and the judge choice break a name with no spaces instead of growing wider than the
  screen.
- **On a TV:** at 1280 and 1920 px nothing moves, except that the Auction and Dakheel settings cards are 4 px taller.
- **Checks:** the lobby with 20 long Latin, Arabic and emoji names from 320 to 1920 px, in Arabic and English, light and dark;
  every game's settings at 320 and 390 px, and for sideways scroll at 1280 and 1920 px, in both languages. The test
  `tests/browser/host-lobby-narrow.spec.mjs` joins long names, pins Pingo's first greeting so it carries one, and checks the
  lobby and every game's settings for sideways scroll and for controls under 48 px or off screen. It fails on main.
- **Deployed 26 Dec 2026** as release `f03a77a`, by a manual run of the deploy workflow (run 52007049385); every step passed.
  Checked on the live site: `/api/health` reports the release with `d1` and `room` ok, and the live stylesheet has the new
  lobby, settings and bubble rules.
- **Next in the responsive pass:** the TV layout, since on 1920 by 1080 and 1280 by 720 the game list starts below the first
  screen and the QR code and instructions stay small; Pingo's bubble sized to its words, since a long greeting covers the bottom
  of the room code tiles for about 2 seconds; the landing page's nav and footer links, which are 26 px tall; then the game
  screens.
