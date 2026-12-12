# Pingo release assessment

**Verdict: GO** — No open Critical or High findings; Medium count within budget

Run `20261208-2338` · branch `main` · commit `1243cc2` · 2026-12-08T23:38:39

## Scorecard

| Area | Score | Critical | High | Medium | Low | Coverage |
|---|---|---|---|---|---|---|
| Security | 6.0/10 | 0 | 0 | 0 | 1 | Code-reviewed only, Not covered |
| QA & functional | 6.0/10 | 0 | 0 | 0 | 0 | Code-reviewed only, Not covered |
| Business & UX validation | 6.0/10 | 0 | 0 | 0 | 0 | Code-reviewed only, Not covered |
| Performance & reliability | 6.0/10 | 0 | 0 | 0 | 2 | Code-reviewed only, Not covered |
| Accessibility, i18n & RTL | 6.0/10 | 0 | 0 | 0 | 4 | Code-reviewed only, Not covered |
| API, data & DevOps | 6.0/10 | 0 | 0 | 1 | 5 | Code-reviewed only, Not covered |
| Architecture & data model | 6.0/10 | 0 | 0 | 1 | 6 | Code-reviewed only, Not covered |

## Findings

| ID | Severity | Confidence | Title | Area | Platform | Location | Owner | Effort | Status |
|---|---|---|---|---|---|---|---|---|---|
| BIZ-001 | High | Confirmed | Guests without an account cannot join by QR or link (baseline; re-verified fixed) | Business & UX validation | web | `apps/server/src/index.ts:40` | product owner + backend | S | fixed |
| BIZ-002 | High | Confirmed | Login lock is per username and address: one username can be guessed from many addresses (owner-accepted trade-off) | Business & UX validation | api | `apps/server/src/accounts.ts:126` | product owner + backend + security role | S | accepted |
| BIZ-004 | High | Confirmed | Delete my data left username and IP rows for login limiting (re-verified fixed) | Business & UX validation | api | `apps/server/src/accounts.ts:183` | backend + product owner | S | fixed |
| LEAD-001 | High | Confirmed | Any socket can take host from an empty or dropped host seat, then read the host view and kick players (compound: SEC-018 + ARCH-004 + SEC-017) | Security | web | `apps/server/src/room.ts:460` | backend | S | fixed |
| OPS-001 | High | Confirmed | No CI pipeline: nothing runs the root ci script on PRs or main | API, data & DevOps | infra | `package.json:13` | owner | M | fixed |
| OPS-002 | High | Confirmed | No documented or rehearsed rollback, and no staging environment | API, data & DevOps | infra | `README.md:43` | owner | M | fixed |
| OPS-004 | High | Confirmed | No backup or restore procedure; D1 Time Travel window (7 days on Free) is undocumented | API, data & DevOps | infra | `README.md:43` | owner | S | fixed |
| OPS-008 | High | Confirmed | Delete my data is incomplete: rate-limit rows, live room state and open sockets keep the account's data | API, data & DevOps | all | `apps/server/src/accounts.ts:183` | backend | M | fixed |
| OPS-011 | High | Confirmed | No server logs, error tracking, uptime monitor or alerts; failures are invisible to the owner | API, data & DevOps | infra | `apps/server/wrangler.toml:1` | platform | S | fixed |
| PERF-001 | High | Confirmed | Landing page JavaScript is 365 KB gzip against a 170 KB budget (2.1x): one eager chunk holds every game screen | Performance & reliability | web | `apps/web/src/games.tsx:1` | frontend | M | fixed |
| QA-016 | High | Confirmed | Sign-in lock is per username and address, so rotating addresses guesses one account's password with no username-wide limit | QA & functional | api | `apps/server/src/accounts.ts:122` | backend | S | fixed |
| SEC-001 | High | Confirmed | Any signed-in socket can send watch and become a host screen: host commands, game start/end and kicks are accepted from a seated phone or a stranger | Security | backend | `apps/server/src/room.ts:262` | backend | M | fixed |
| SEC-003 | High | Confirmed | Login rate limit is check-then-write, so parallel guesses are all checked | Security | backend | `apps/server/src/accounts.ts:92` | backend | S | fixed |
| SEC-012 | High | Confirmed | A logged-in stranger can take a seated player's seat with watch then join, and then receives that player's secret role | Security | backend | `apps/server/src/room.ts:262` | backend | M | fixed |
| SEC-013 | High | Confirmed | Amplitude session replay records 100% of sessions with plain text (player names, game text) and autocapture is on, with no consent step found | Security | web | `apps/web/src/main.tsx:21` | web | S | fixed |
| SEC-016 | High | Confirmed | No per-address limit on sign-in across usernames: one address can try one password against many accounts | Security | backend | `apps/server/src/accounts.ts:126` | backend | S | fixed |
| A11Y-001 | High | Likely | Arabic (default): scale target and team markers are mirrored relative to the words on the line | Accessibility, i18n & RTL | web | `apps/web/src/scale.tsx:16` | frontend | S | fixed |
| ARCH-004 | High | Likely | Any socket can become a 'screen' with a self-chosen watch token and receive the running game's host view; the ARCH-004 fix covers only the no-watch path | Architecture & data model | backend | `apps/server/src/room.ts:290` | backend | S | fixed |
| ARCH-016 | High | Likely | A socket can claim the TV role with a client-chosen token and then act as host or as another player | Architecture & data model | backend | `apps/server/src/room.ts:262` | backend | M | fixed |
| OPS-018 | High | Likely | Unauthenticated failed-login traffic writes to D1 on every attempt and can exhaust the free daily write quota | API, data & DevOps | api | `apps/server/src/accounts.ts:169` | platform | M | fixed |
| PERF-007 | High | Likely | Letters dictionary (276,246 words, 3.67 MB source) is built at module load in the Room Durable Object: about 100 ms init and about 40 MB heap per isolate on a 128 MB limit | Performance & reliability | backend | `packages/games/letters/src/dictionary.ts:14` | backend | M | fixed |
| PERF-018 | High | Likely | Delete my data fails for heavy accounts: it makes two D1 queries per finished game plus one Room call per room before the delete batch, which can exceed the Workers Free 50-subrequest limit | Performance & reliability | backend | `apps/server/src/accounts.ts:226` | backend | S | fixed |
| QA-007 | High | Likely | Players on one Wi-Fi network cannot all sign up: the 11th sign-up in an hour is refused | QA & functional | web | `apps/server/src/accounts.ts` | backend | S | fixed |
| ARCH-001 | Medium | Confirmed | A game's id is registered in about 13 files with no single source, so a new game touches all of them | Architecture & data model | all | `apps/server/src/room.ts:29` | backend | S | fixed |
| ARCH-002 | Medium | Confirmed | Room still dispatches games by hand: a 559-line referee class with a residual per-game branch; the strangler adapter is only partly done | Architecture & data model | backend | `apps/server/src/room.ts:286` | backend | M | fixed |
| ARCH-003 | Medium | Confirmed | View routing fails open: an unlisted game id is served Al-Dakheel's views | Architecture & data model | backend | `apps/server/src/room.ts:163` | backend | S | fixed |
| ARCH-006 | Medium | Confirmed | Saved-game ownership is a JSON blob matched with LIKE, with no join table, foreign key or index | Architecture & data model | backend | `apps/server/src/accounts.ts:31` | backend | M | fixed |
| ARCH-007 | Medium | Confirmed | Seen-question keys use three different identity schemes; some are English display text | Architecture & data model | backend | `packages/games/five-right/src/index.ts:8` | backend | M | fixed |
| ARCH-009 | Medium | Confirmed | Web screen state is concentrated in two very large components; i18n is one 1,565-line file; all three are the most-changed files | Architecture & data model | web | `apps/web/src/games.tsx:1` | frontend | M | fixed |
| BIZ-003 | Medium | Confirmed | Login lock on a shared network blocked every account on that address (re-verified fixed) | Business & UX validation | api | `apps/server/src/accounts.ts:126` | backend | S | fixed |
| BIZ-005 | Medium | Confirmed | Saved history showed the raw id 'mafiaApp' for app-narrated Mafia (re-verified fixed; no test) | Business & UX validation | web | `apps/web/src/screens/home.tsx:72` | frontend | S | fixed |
| BIZ-006 | Medium | Confirmed | Name rule differs by layer: join screen and shared schema accept 20 characters, the engine and the server accept 16 (reopened) | Business & UX validation | all | `packages/engine/src/lobby.ts:29` | frontend + engine | S | fixed |
| BIZ-007 | Medium | Confirmed | Al-Dakheel ships as the word variant, not the PLAN 5.2 location variant (owner decision) | Business & UX validation | web | `packages/games/dakheel/src/index.ts:67` | product owner + game engine | S | accepted |
| BIZ-008 | Medium | Confirmed | x2 stacks with a hidden double cell to x4 (owner decision) | Business & UX validation | web | `packages/games/seen-jeem/src/index.ts:257` | product owner + game engine | S | accepted |
| BIZ-018 | Medium | Confirmed | Answer Right: the code ends the answer at zero, but the timer hint says the game does not stop it | Business & UX validation | web | `packages/games/seen-jeem/src/index.ts:228` | product owner + game engine | S | fixed |
| OPS-006 | Medium | Confirmed | Username uniqueness is case-sensitive in the database; case-variant duplicate accounts are accepted | API, data & DevOps | backend | `apps/server/migrations/0002_accounts.sql:4` | backend | S | fixed |
| OPS-009 | Medium | Confirmed | No retention jobs: expired sessions, stale failed-login rows and dormant rooms are never purged | API, data & DevOps | backend | `apps/server/src/room.ts:102` | backend | M | fixed |
| OPS-015 | Medium | Confirmed | Display-name limits disagree: 20 characters at registration, 16 at join, so 17 to 20 character names fail to join | API, data & DevOps | all | `apps/server/src/accounts.ts:66` | backend | S | fixed |
| OPS-024 | Medium | Confirmed | Deploy applies the migration and deploys the Worker before the web build, and CI never runs the web build | API, data & DevOps | infra | `.github/workflows/deploy.yml:48` | owner | S | fixed |
| OPS-025 | Medium | Confirmed | No automated migration gate: nothing checks for destructive DDL, nothing rehearses on a fresh or copied database, and deploy skips staging | API, data & DevOps | infra | `.github/workflows/deploy.yml:48` | owner | M | accepted |
| OPS-026 | Medium | Confirmed | Weekly production export is kept 90 days, but the workflow header and runbook say 7 days; the file holds password hashes | API, data & DevOps | infra | `.github/workflows/export.yml:44` | owner | S | fixed |
| OPS-029 | Medium | Confirmed | Alerting is one GitHub failure e-mail for the uptime check; no error-rate, latency or backup alert, and no error tracking for the web app | API, data & DevOps | infra | `.github/workflows/uptime.yml:1` | owner | M | open |
| PERF-002 | Medium | Confirmed | Question banks are imported eagerly: 105 KB gzip (29% of landing JS) that only seen-jeem players need | Performance & reliability | web | `packages/games/seen-jeem/src/questions.ts:2` | frontend | S | fixed |
| PERF-003 | Medium | Confirmed | Session replay records 100% of sessions: about 101 KB gzip of rrweb is fetched and run on every visit (owner decision) | Performance & reliability | web | `apps/web/src/main.tsx:21` | product + frontend | S | fixed |
| PERF-005 | Medium | Confirmed | Account history scans every saved game: LIKE on a JSON column reads all rows of all players per request | Performance & reliability | backend | `apps/server/src/accounts.ts:32` | backend | M | fixed |
| PERF-020 | Medium | Confirmed | For returning visitors who accepted analytics, the Amplitude SDK (76 kB gzip) loads on idle, taking initial JS to about 202 kB gzip against the 170 kB budget | Performance & reliability | web | `apps/web/src/lib/analytics.ts:45` | frontend | S | fixed |
| QA-001 | Medium | Confirmed | Sign-in rejects a username with a stray space that sign-up accepted | QA & functional | web | `apps/server/src/accounts.ts:89` | backend | S | fixed |
| QA-002 | Medium | Confirmed | Usernames are case-sensitive: a different capital letter fails sign-in and creates a near-duplicate account | QA & functional | web | `apps/server/src/accounts.ts:89` | backend | M | fixed |
| QA-003 | Medium | Confirmed | Five wrong passwords by anyone lock the real owner out of their account for 15 minutes | QA & functional | web | `apps/server/src/accounts.ts:86` | backend | M | fixed |
| QA-009 | Medium | Confirmed | Finished Dakheel and human-narrated Mafia games are never saved: no history, and Dakheel words repeat across games | QA & functional | backend | `apps/server/src/room.ts:59` | backend | S | fixed |
| QA-010 | Medium | Confirmed | The Room Durable Object (all live game intents and host permissions) has no automated test; the suite is green while QA-007 exists | QA & functional | backend | `apps/server/src/room.ts:1` | qa | M | fixed |
| QA-015 | Medium | Confirmed | Guests who type a room code (no sign-up) are told the room does not exist | QA & functional | web | `apps/server/src/index.ts:48` | backend | S | fixed |
| SEC-002 | Medium | Confirmed | Login lockout was keyed on the username only, so any network could lock out any account (now keyed per username and address) | Security | backend | `apps/server/src/accounts.ts:126` | backend | S | fixed |
| SEC-014 | Medium | Confirmed | Password hashing uses PBKDF2-SHA256 at 50,000 iterations, below current guidance | Security | backend | `apps/server/src/accounts.ts:4` | backend | M | accepted |
| SEC-017 | Medium | Confirmed | A player removed by the host can keep playing the running game through a watch socket | Security | backend | `apps/server/src/room.ts:463` | backend | M | fixed |
| SEC-018 | Medium | Confirmed | The host role of a guest-opened TV, or an empty host seat, can be taken by any socket that knows the room code | Security | backend | `apps/server/src/room.ts:471` | backend | M | fixed |
| A11Y-002 | Medium | Likely | Light theme: gold accent and some team colours used as text fail 4.5:1 (2.06 to 2.94:1) | Accessibility, i18n & RTL | web | `apps/web/src/index.css:329` | frontend | M | fixed |
| A11Y-004 | Medium | Likely | Host seat menu opens as a dialog without moving focus; no Escape or focus return; list items turned into buttons | Accessibility, i18n & RTL | web | `apps/web/src/App.tsx:455` | frontend | S | fixed |
| A11Y-005 | Medium | Likely | Join-by-code input has no visible focus indicator (the field is hidden under the four boxes) | Accessibility, i18n & RTL | web | `apps/web/src/index.css:363` | frontend | S | fixed |
| A11Y-006 | Medium | Likely | Phone controls below the project's 48 px target rule (36 to 44 px), including the top-bar sign-out and language controls | Accessibility, i18n & RTL | web | `apps/web/src/index.css:566` | frontend | S | fixed |
| A11Y-007 | Medium | Likely | Letters board on the phone: 225 unnamed cell buttons of about 20 px, with no coordinates | Accessibility, i18n & RTL | web | `apps/web/src/letters.tsx:24` | frontend | M | accepted |
| A11Y-008 | Medium | Likely | Icon-only buttons without accessible names: judge buttons (check and cross emoji) and the wager plus and minus | Accessibility, i18n & RTL | web | `apps/web/src/seen-jeem.tsx:137` | frontend | S | fixed |
| A11Y-009 | Medium | Likely | Game text inputs have only a placeholder as their label (the hint disappears on typing) | Accessibility, i18n & RTL | web | `apps/web/src/charades.tsx:93` | frontend | S | fixed |
| A11Y-010 | Medium | Likely | Drawing pad accepts pointer input only; the drawer role has no keyboard or screen-reader route | Accessibility, i18n & RTL | web | `apps/web/src/drawing.tsx:109` | frontend | M | fixed |
| A11Y-011 | Medium | Likely | English UI shows the Arabic word to the drawer and the charade actor | Accessibility, i18n & RTL | web | `apps/web/src/drawing.tsx:101` | frontend | S | fixed |
| A11Y-012 | Medium | Likely | Colour-only encoding: cipher key cards (red and green), and scale markers identified by colour and a tooltip | Accessibility, i18n & RTL | web | `apps/web/src/cipher.tsx:16` | frontend | M | fixed |
| A11Y-013 | Medium | Likely | TV: labels, chips and captions set at 13 to 18 px (below the 20 px the app uses for TV copy) | Accessibility, i18n & RTL | web | `apps/web/src/index.css:343` | frontend | S | fixed |
| A11Y-014 | Medium | Likely | Arabic plural forms are not handled; counts use one form for every number | Accessibility, i18n & RTL | web | `apps/web/src/lib/i18n.ts:409` | frontend | M | fixed |
| A11Y-031 | Medium | Likely | Cipher word bank is Arabic-only (string[]), so English players see Arabic words; the grid is also forced dir=rtl | Accessibility, i18n & RTL | web | `packages/games/cipher/src/words.ts:2` | content + frontend | M | fixed |
| ARCH-005 | Medium | Likely | Finishing a game is not atomic: the once-only flag is set before the history and seen-question writes | Architecture & data model | backend | `apps/server/src/room.ts:171` | backend | S | fixed |
| ARCH-008 | Medium | Likely | Seen-question history grows without bound, and each game end writes players × questions rows | Architecture & data model | backend | `apps/server/src/room.ts:182` | backend | M | fixed |
| ARCH-017 | Medium | Likely | The account id is used as the seat playerId and is broadcast to every room member | Architecture & data model | backend | `apps/server/src/room.ts:243` | backend | M | fixed |
| ARCH-018 | Medium | Likely | No GameModule contract: the 17 game packages expose divergent setup/act signatures and the PLAN interface was not built | Architecture & data model | all | `packages/games/letters/src/index.ts:1` | backend | L | open |
| ARCH-019 | Medium | Likely | Room DO writes game history and seen-questions, accounts.ts reads and deletes the same tables, and broadcast() writes to D1 | Architecture & data model | backend | `apps/server/src/room.ts:218` | backend | M | fixed |
| ARCH-020 | Medium | Likely | Game timers are enforced only when a client reports them, not by the platform | Architecture & data model | web | `apps/web/src/cipher.tsx:70` | backend | M | fixed |
| ARCH-021 | Medium | Likely | Error codes are untyped strings with three envelopes, and most codes fall back to a generic message | Architecture & data model | all | `apps/web/src/App.tsx:233` | backend | S | fixed |
| ARCH-022 | Medium | Likely | The server-to-client game view is typed as unknown and the web client holds it as any | Architecture & data model | web | `packages/shared/src/index.ts:31` | backend | M | fixed |
| ARCH-023 | Medium | Likely | Web client imports runtime constants from game packages, so question content ships in the browser bundle | Architecture & data model | web | `apps/web/src/seen-jeem.tsx:1` | backend | S | fixed |
| ARCH-024 | Medium | Likely | The Worker bundle carries a 3.67 MB Arabic dictionary and builds its Set at module load | Architecture & data model | backend | `packages/games/letters/src/dictionary.ts:14` | backend | M | fixed |
| ARCH-025 | Medium | Likely | The room model has no owner, visibility or per-room capacity, so host transfer loses ownership | Architecture & data model | backend | `packages/engine/src/lobby.ts:14` | backend | S | fixed |
| ARCH-026 | Medium | Likely | The game registry has no publicAllowed or licence field, so the public-launch gate cannot be enforced in code | Architecture & data model | all | `apps/server/src/room.ts:510` | backend | S | fixed |
| BIZ-009 | Medium | Likely | TV Kick button shown on a screen that is not host (re-verified fixed; no test) | Business & UX validation | web | `apps/web/src/screens/host.tsx:251` | frontend + backend | S | fixed |
| OPS-003 | Medium | Likely | WebSocket protocol has no version; Pages and Worker deploys can drift apart silently | API, data & DevOps | api | `packages/shared/src/index.ts:14` | backend | M | fixed |
| OPS-010 | Medium | Likely | A transient D1 failure permanently drops a finished game's history and question marks | API, data & DevOps | backend | `apps/server/src/room.ts:171` | backend | S | fixed |
| OPS-022 | Medium | Likely | Deploy job trusts any workflow_run from a branch named main and any workflow_dispatch ref, with production secrets | API, data & DevOps | infra | `.github/workflows/deploy.yml:9` | owner | S | fixed |
| OPS-023 | Medium | Likely | Production Cloudflare secrets are in job-level env while pnpm install runs package install scripts | API, data & DevOps | infra | `.github/workflows/deploy.yml:28` | owner | S | fixed |
| OPS-028 | Medium | Likely | A Worker rollback to a build with protocol 1 strands every open page on protocol 2 until the page is reloaded and the Pages build is rolled back too | API, data & DevOps | api | `apps/server/src/room.ts:235` | owner | S | fixed |
| PERF-004 | Medium | Likely | Drawing: each stroke resends the whole drawing to every socket, and the full game state is cloned and saved per action | Performance & reliability | backend | `apps/server/src/room.ts:223` | backend | M | fixed |
| PERF-008 | Medium | Likely | Seen-jeem question bank (1,676 questions) is also built at Room module load: about 22 ms init and 3 MB heap on every isolate | Performance & reliability | backend | `packages/games/seen-jeem/src/questions.ts:31` | backend | S | fixed |
| PERF-009 | Medium | Likely | Username lookup uses lower(username) and cannot use the UNIQUE index: full scan of users on every register and login | Performance & reliability | backend | `apps/server/src/accounts.ts:91` | backend | S | fixed |
| PERF-010 | Medium | Likely | Login rate-limit table grows without bound: every failed sign-in for any username typed adds rows, and nothing prunes them | Performance & reliability | backend | `apps/server/src/accounts.ts:169` | backend | S | fixed |
| PERF-014 | Medium | Likely | TV screen re-renders the whole game tree on every message, and 15 game components re-render twice a second for their countdown | Performance & reliability | web | `apps/web/src/ui.tsx:82` | frontend | M | fixed |
| PERF-015 | Medium | Likely | Each room action writes the full game state and the timestamp to Durable Object storage, and several writes are redundant | Performance & reliability | backend | `apps/server/src/room.ts:95` | backend | S | fixed |
| PERF-019 | Medium | Likely | room_members grows by one row per room per signed-in player and is never pruned; sign-out and delete-my-data then fan out one Room call per row | Performance & reliability | backend | `apps/server/src/room.ts:452` | backend | M | fixed |
| QA-006 | Medium | Likely | Browser suite is red on main: secret-hitler fails on 2 of 2 runs, charades failed once | QA & functional | web | `tests/browser/secret-hitler.spec.mjs:6` | qa | M | fixed |
| SEC-004 | Medium | Likely | Registration has no rate limit and reveals whether a username exists | Security | backend | `apps/server/src/accounts.ts:62` | backend | S | fixed |
| SEC-019 | Medium | Likely | Deploy workflow releases production secrets with no reviewer gate and runs install scripts with them in the environment | Security | infra | `.github/workflows/deploy.yml:9` | platform | S | fixed |
| ARCH-010 | Low | Confirmed | Migration 0001 creates 9 tables that no code uses, and PLAN's D1-held content was never built; no ADR records the change | Architecture & data model | backend | `apps/server/migrations/0001_init.sql:4` | backend | S | accepted |
| ARCH-011 | Low | Confirmed | Timestamps use mixed units, and the one column default is in seconds while the code writes milliseconds | Architecture & data model | backend | `apps/server/migrations/0002_accounts.sql:26` | backend | S | fixed |
| ARCH-013 | Low | Confirmed | Sessions and login attempts are never pruned, and sessions have no index on user_id | Architecture & data model | backend | `apps/server/src/accounts.ts:187` | backend | S | fixed |
| ARCH-014 | Low | Confirmed | Dead configuration and protocol parts: ADMIN_PIN is declared and never read; the echo server message is never sent | Architecture & data model | backend | `apps/server/src/index.ts:8` | backend | S | fixed |
| ARCH-027 | Low | Confirmed | teamOf is copied into four game packages | Architecture & data model | all | `packages/games/seen-jeem/src/index.ts:181` | backend | S | fixed |
| ARCH-030 | Low | Confirmed | Tracked file with a space in its name, and the letters word-list generator is not in the repo | Architecture & data model | all | `tests/browser/tmp-mafia-shot.spec 2.mjs:1` | backend | S | accepted |
| ARCH-031 | Low | Confirmed | About 70 exports from game index files are referenced nowhere outside their package | Architecture & data model | all | `packages/games/scale/src/index.ts:1` | backend | S | false-positive |
| ARCH-032 | Low | Confirmed | Two games depend on content inside another game's package | Architecture & data model | all | `packages/games/board-quiz/src/index.ts:2` | backend | M | fixed |
| ARCH-035 | Low | Confirmed | A pending migration copy duplicates an index that migration 0011 already created, and the migration numbering has a gap at 0005 | Architecture & data model | backend | `apps/server/migrations-pending/0005_sessions_user_index 2.sql:4` | backend | S | fixed |
| ARCH-036 | Low | Confirmed | seen_questions is a legacy table with no writer, but account deletion still deletes from it | Architecture & data model | backend | `apps/server/src/accounts.ts:251` | backend | S | open |
| ARCH-037 | Low | Confirmed | The web imports Mafia's role data and auto-setup as values from the game package root, so the full Mafia rules ship to phones and TVs | Architecture & data model | web | `apps/web/src/setup/MafiaSetup.tsx:4` | frontend | S | open |
| ARCH-038 | Low | Confirmed | packages/shared depends on all 16 game packages (type-only), so the wire contract changes whenever a game's view type changes | Architecture & data model | all | `packages/shared/src/game-views.ts:4` | backend | M | open |
| ARCH-039 | Low | Confirmed | Architecture-fitness tests do not guard the web-to-shared, server-to-web and shared-to-games rules, and the type-only cycle through shared's index, light and manifest is untested | Architecture & data model | all | `apps/server/src/architecture-rules.test.ts:9` | frontend | S | open |
| ARCH-040 | Low | Confirmed | Environment values are hard-coded to the production origin in code, so a staging or preview Worker without PUBLIC_ORIGIN uses production's rules | Architecture & data model | backend | `apps/server/src/room.ts:536` | backend | S | open |
| BIZ-010 | Low | Confirmed | Room '12 hours without activity' copy overclaims: an open screen keeps the room alive (reopened) | Business & UX validation | api | `packages/engine/src/expiry.ts:6` | product owner + backend | S | fixed |
| BIZ-011 | Low | Confirmed | Account history shows only 10 games per page (owner decision: paging) | Business & UX validation | api | `apps/server/src/accounts.ts:48` | product owner | S | accepted |
| BIZ-012 | Low | Confirmed | Game names differed between the landing page and the picker (re-verified fixed) | Business & UX validation | web | `apps/web/src/landing.tsx:17` | product owner + frontend | S | fixed |
| BIZ-013 | Low | Confirmed | Arabic name of the Mafia Queen role: 'البنت' (translation judgement) | Business & UX validation | web | `apps/web/src/lib/i18n/game-mafia.ts:31` | product owner | S | accepted |
| BIZ-014 | Low | Confirmed | game_history table is unused; finished games live in saved_games (PLAN 9.1 wording) | Business & UX validation | api | `apps/server/migrations/0009_drop_unused_tables.sql:1` | product owner + backend | S | accepted |
| BIZ-015 | Low | Confirmed | Answer Right timer: owner decided it is informational (not auto-ending) | Business & UX validation | web | `packages/games/seen-jeem/src/index.ts:228` | product owner + game engine | S | accepted |
| BIZ-016 | Low | Confirmed | Questions shown in a game ended early count as seen (owner decision) | Business & UX validation | api | `apps/server/src/room.ts:322` | product owner + backend | S | accepted |
| BIZ-017 | Low | Confirmed | A kick is not a ban (owner decision); the code blocks the seat for 10 minutes (see BIZ-019) | Business & UX validation | api | `apps/server/src/room.ts:40` | product owner + game engine | S | accepted |
| BIZ-019 | Low | Confirmed | Kicked player is blocked for 10 minutes and sees a generic error, which contradicts the owner decision (kick is not a ban) | Business & UX validation | api | `apps/server/src/room.ts:445` | product owner + game engine | S | fixed |
| BIZ-020 | Low | Confirmed | Owner PIN unlock: lock timing differs from PLAN (10 minutes) and counts a correct PIN against the limit | Business & UX validation | api | `apps/server/src/accounts.ts:84` | backend + product owner | S | fixed |
| BIZ-021 | Low | Confirmed | Usernames allow English letters, digits and underscore only; PLAN allows Arabic names (open question) | Business & UX validation | api | `apps/server/src/auth.ts:16` | product owner | S | fixed |
| OPS-005 | Low | Confirmed | Migrations are forward-only with unguarded DDL; re-running a statement by hand fails | API, data & DevOps | infra | `apps/server/migrations/0004_saved_standings.sql:2` | backend | S | fixed |
| OPS-007 | Low | Confirmed | Hot lookups scan whole tables: sessions by user, saved games by member, users by lower(username) | API, data & DevOps | backend | `apps/server/src/accounts.ts:32` | backend | M | fixed |
| OPS-012 | Low | Confirmed | Health endpoint checks D1 only, reports no release id, and turns a D1 failure into a bare 500 | API, data & DevOps | api | `apps/server/src/index.ts:26` | backend | S | fixed |
| OPS-014 | Low | Confirmed | Error responses use three different shapes; unknown API routes return plain text | API, data & DevOps | api | `apps/server/src/index.ts:54` | backend | S | fixed |
| OPS-016 | Low | Confirmed | Saved-games history returns a fixed 10 rows with no pagination; older games cannot be reached | API, data & DevOps | api | `apps/server/src/accounts.ts:32` | backend | S | fixed |
| OPS-019 | Low | Confirmed | Nine tables and the features flag table are created but never read; the feature flags are not real switches | API, data & DevOps | backend | `apps/server/migrations/0001_init.sql:5` | backend | S | open |
| OPS-031 | Low | Confirmed | CI has no lint, no secret scan and no dependency audit | API, data & DevOps | infra | `package.json:13` | owner | S | open |
| OPS-032 | Low | Confirmed | README and runbook contradict each other and the code: reserved tables, RPO/RTO, export, staging, pnpm version and cross-references | API, data & DevOps | infra | `README.md:1` | owner | S | open |
| OPS-033 | Low | Confirmed | Duplicate copies with ' 2' in the name sit in the repo, including one in the migrations-pending folder | API, data & DevOps | infra | `apps/server/migrations-pending/0005_sessions_user_index 2.sql:1` | owner | S | fixed |
| PERF-006 | Low | Confirmed | zod (schema library, about 59 KB minified) ships to every phone and TV only for RoomCode and message schemas | Performance & reliability | web | `packages/shared/src/index.ts:1` | frontend | S | fixed |
| PERF-013 | Low | Confirmed | Room broadcast: the current protocol (v2, sent by the web client) still serialises the lobby and the game view per socket; the lobby-once fix covers only protocol v1 clients | Performance & reliability | backend | `apps/server/src/room.ts:223` | backend | S | open |
| PERF-017 | Low | Confirmed | Unused flag and country assets (about 6 MB) sit in the web source tree and are deployed with public assets | Performance & reliability | web | `apps/web/src/assets/countries.json:1` | frontend | S | accepted |
| QA-012 | Low | Confirmed | Landing page keeps a second inline ar/en dictionary outside lib/i18n.ts | QA & functional | web | `apps/web/src/landing.tsx:28` | frontend | S | fixed |
| QA-014 | Low | Confirmed | Lobby broadcast gives every socket the account id of each signed-in player | QA & functional | backend | `apps/server/src/room.ts:219` | backend | S | fixed |
| QA-017 | Low | Confirmed | Display names cut at 20 characters can end in half an emoji (broken glyph shown to other players) | QA & functional | api | `apps/server/src/accounts.ts:105` | backend | S | fixed |
| SEC-010 | Low | Confirmed | No security headers configured in the repo for the Pages site (CSP, frame protection, nosniff) | Security | web | `apps/web/public:1` | web | S | fixed |
| SEC-015 | Low | Confirmed | A successful sign-in cleared the per-address failure counter (that counter no longer exists; the spray gap it left is SEC-016) | Security | backend | `apps/server/src/accounts.ts:126` | backend | S | fixed |
| A11Y-003 | Low | Likely | Turns, results and connection changes are not announced (no live region for game state) | Accessibility, i18n & RTL | web | `apps/web/src/App.tsx:386` | frontend | M | fixed |
| A11Y-015 | Low | Likely | Control boundaries in light and dark themes are below 3:1 (1.44:1 light, 1.62:1 dark) on selectable cards and rows | Accessibility, i18n & RTL | web | `apps/web/src/index.css:409` | frontend | S | fixed |
| A11Y-016 | Low | Likely | Sign-up username error is an alert that is re-announced on every keystroke while the name is invalid | Accessibility, i18n & RTL | web | `apps/web/src/App.tsx:612` | frontend | S | fixed |
| A11Y-017 | Low | Likely | Language switch: names are 'EN' and 'ع' (one Arabic letter) and are hard-coded, not from i18n | Accessibility, i18n & RTL | web | `apps/web/src/App.tsx:78` | frontend | S | fixed |
| A11Y-018 | Low | Likely | Sign-in and sign-up forms: password hint and error not tied to the field; login fields lack dir; username Enter does nothing | Accessibility, i18n & RTL | web | `apps/web/src/App.tsx:615` | frontend | S | fixed |
| A11Y-019 | Low | Likely | Repeated generic names: TV kick buttons are all 'Kick' with no player; picker cards use aria-pressed on a navigation button | Accessibility, i18n & RTL | web | `apps/web/src/App.tsx:320` | frontend | S | fixed |
| A11Y-020 | Low | Likely | Settings groups have no group semantics; the Reveal control is a div inside a button without aria-expanded | Accessibility, i18n & RTL | web | `apps/web/src/ui.tsx:95` | frontend | S | fixed |
| A11Y-021 | Low | Likely | English words and room codes inside Arabic pages have no language markup; the TV room code tiles use aria-label on a plain div | Accessibility, i18n & RTL | web | `apps/web/src/App.tsx:299` | frontend | S | fixed |
| A11Y-022 | Low | Likely | Page title is the same on every app screen (static Arabic title; only the landing page changes it) | Accessibility, i18n & RTL | web | `apps/web/src/landing.tsx:122` | frontend | S | open |
| A11Y-023 | Low | Likely | No skip link; the top bar (up to 6 controls) is repeated on every screen before the content | Accessibility, i18n & RTL | web | `apps/web/src/App.tsx:56` | frontend | S | fixed |
| A11Y-024 | Low | Likely | Landing page strings sit in an inline dictionary outside lib/i18n.ts, so the parity test does not cover them; the count of games is out of date | Accessibility, i18n & RTL | web | `apps/web/src/landing.tsx:28` | frontend | S | fixed |
| A11Y-025 | Low | Likely | Numerals: static Arabic copy uses Arabic-Indic digits, live counts use Western digits, and dates depend on the browser | Accessibility, i18n & RTL | web | `apps/web/src/lib/i18n.ts:16` | frontend | S | open |
| A11Y-026 | Low | Likely | Arabic register and address form are mixed (singular 'افتح' and plural 'افتحوا'; dialect and MSA in the same screens) | Accessibility, i18n & RTL | web | `apps/web/src/lib/i18n.ts:9` | frontend | M | fixed |
| A11Y-027 | Low | Likely | RTL results: rank '1.' renders after the name in Arabic, and the podium is read 2nd, 1st, 3rd | Accessibility, i18n & RTL | web | `apps/web/src/results.tsx:39` | frontend | S | fixed |
| A11Y-028 | Low | Likely | Arabic typography: negative letter-spacing on the Arabic app name, 1.1 line height on Arabic headlines, body line height not set | Accessibility, i18n & RTL | web | `apps/web/src/index.css:44` | frontend | S | fixed |
| A11Y-029 | Low | Likely | Two skip links on every app screen (both first in tab order, both target #main) | Accessibility, i18n & RTL | web | `apps/web/src/main.tsx:21` | frontend | S | open |
| A11Y-030 | Low | Likely | Arabic landing kicker reads as unclear copy ('ألعاب الجليس بعدت والمجموعات') | Accessibility, i18n & RTL | web | `apps/web/src/lib/i18n/landing.ts:6` | content | S | open |
| ARCH-012 | Low | Likely | Usernames are normalised inconsistently: case-sensitive uniqueness, and sign-in does not trim what registration trimmed | Architecture & data model | backend | `apps/server/src/accounts.ts:89` | backend | S | fixed |
| ARCH-028 | Low | Likely | Host-settings slugs are looked up with non-null assertions at module load, so a renamed slug breaks the whole web app | Architecture & data model | web | `apps/web/src/games.tsx:51` | backend | S | fixed |
| ARCH-029 | Low | Likely | Drawing state is saved as one snapshot per action, and strokes can grow it to hundreds of kilobytes | Architecture & data model | backend | `packages/games/drawing/src/index.ts:98` | backend | M | fixed |
| ARCH-041 | Low | Likely | Nine duplicated 6-line blocks across games and the web (board-quiz and seen-jeem; charades and who-am-i screens) | Architecture & data model | all | `packages/games/board-quiz/src/index.ts:1` | backend | S | open |
| OPS-017 | Low | Likely | Config gaps: workers.dev hostname not disabled, PUBLIC_ORIGIN optional, ADMIN_PIN declared but unused | API, data & DevOps | infra | `apps/server/wrangler.toml:1` | platform | S | fixed |
| OPS-030 | Low | Likely | Room codes, which are join credentials, reach Workers Logs and analytics URLs | API, data & DevOps | api | `apps/server/src/index.ts:89` | backend | S | open |
| OPS-034 | Low | Likely | Account deletion is not atomic: the room and game-row steps run before the batch, so a failure leaves a partial deletion | API, data & DevOps | api | `apps/server/src/accounts.ts:223` | backend | S | open |
| PERF-011 | Low | Likely | Expired sessions are never deleted, and deleting an account scans sessions without an index on user_id | Performance & reliability | backend | `apps/server/src/accounts.ts:193` | backend | S | fixed |
| PERF-016 | Low | Likely | The 12-hour idle expiry runs only when a room is touched: abandoned rooms keep their storage forever | Performance & reliability | backend | `apps/server/src/room.ts:102` | backend | S | fixed |
| PERF-021 | Low | Likely | The Letters word list (3.39 MB text, 672 kB gzip) is fetched by the Room Durable Object once per isolate on the first word check | Performance & reliability | backend | `apps/server/src/room.ts:17` | backend | M | open |
| PERF-022 | Low | Likely | The daily cron deletes all expired sessions in one unbounded statement, while sign-in prunes only 50 per call | Performance & reliability | backend | `apps/server/src/index.ts:103` | backend | S | fixed |
| QA-004 | Low | Likely | Google sign-in creates an account with no Google id when Google's user-info call fails | QA & functional | web | `apps/server/src/accounts.ts:133` | backend | S | fixed |
| QA-011 | Low | Likely | Team names are Arabic-only literals in game state; English players see Arabic team labels | QA & functional | web | `packages/games/charades/src/index.ts:47` | frontend | S | fixed |
| QA-013 | Low | Likely | Room codes are generated with Math.random, which is not a secure random source | QA & functional | all | `packages/shared/src/index.ts:38` | frontend | S | fixed |
| SEC-005 | Low | Likely | Login timing reveals whether a username exists | Security | backend | `apps/server/src/accounts.ts:96` | backend | S | fixed |
| SEC-006 | Low | Likely | Open game sockets keep signed-in access after logout or account deletion | Security | backend | `apps/server/src/room.ts:135` | backend | M | fixed |
| SEC-007 | Low | Likely | Any signed-in user can check whether a room code is live (existence oracle, no rate limit) | Security | backend | `apps/server/src/index.ts:33` | backend | S | fixed |
| SEC-008 | Low | Likely | Usernames are case-sensitive at login and register at HEAD, so 'Alice' and 'alice' can be separate accounts | Security | backend | `apps/server/src/accounts.ts:93` | backend | S | fixed |
| SEC-009 | Low | Likely | Dependency advisories: zod (shipped in the Worker via @pingo/shared) has a memory-exhaustion advisory; most others are dev tooling | Security | all | `pnpm-lock.yaml:1` | platform | S | fixed |
| SEC-020 | Low | Likely | Non-host screens receive the TV host view; there is no spectator view, so any future TV-only field reaches every socket | Security | backend | `apps/server/src/room.ts:290` | backend | M | open |
| ARCH-015 | Info | Confirmed | Opinion: game ids, cover file names and package names use three different naming styles | Architecture & data model | all | `apps/web/src/lib/games-catalog.ts:9` | frontend | S | accepted |
| ARCH-033 | Info | Confirmed | Room codes default to Math.random in the shared package | Architecture & data model | all | `packages/shared/src/index.ts:38` | backend | S | fixed |
| ARCH-034 | Info | Confirmed | No CI workflow and no architecture-fitness tests guard the layering rules | Architecture & data model | all | `package.json:1` | backend | S | fixed |
| OPS-020 | Info | Confirmed | No secret values found in tracked files; secret and variable names recorded for the deploy checklist | API, data & DevOps | infra | `apps/server/wrangler.toml:1` | platform | S | accepted |
| OPS-021 | Info | Confirmed | Free-tier rule: no paid feature found in the infrastructure config | API, data & DevOps | infra | `apps/server/wrangler.toml:1` | platform | S | accepted |
| SEC-011 | Info | Confirmed | Info: no Origin check on WebSocket upgrade; Google OAuth state cookie not cleared; unused ADMIN_PIN binding | Security | backend | `apps/server/src/index.ts:43` | backend | S | fixed |
| QA-005 | Info | Likely | Sign-in timing reveals whether a username exists (unknown users skip the password hash) | QA & functional | api | `apps/server/src/accounts.ts:91` | backend | S | fixed |

## Detail

### BIZ-001 — Guests without an account cannot join by QR or link (baseline; re-verified fixed)
*High · Confirmed · UC-02 Join by QR (guest) / PLAN section 3 · web · `apps/server/src/index.ts:40`*

**Impact:** Guests can join by QR or link, as PLAN section 2 promises.
**Expected:** Guest joins the lobby.  
**Actual:** Guest joins the lobby (verified by test; not run in a browser).

**Steps to reproduce:**
1. Open /join/ABCD on a phone with no pingo_session cookie.
2. Enter a name and join.
3. Expect a lobby seat and a guest token.

**Evidence:**
```
Re-check on main bb7e1b4: the WebSocket route in index.ts has no session gate any more (no login_required on /ws/:code). guest-join.test.ts passes (2 tests) under the zod 4 alias.
```

**Fix (S):** None needed. Keep guest-join.test.ts in CI.
**Test:** `apps/server/src/security/guest-join.test.ts` (passing)
**Also at:** `apps/web/src/App.tsx (guest JoinScreen on /join/CODE)`

### BIZ-002 — Login lock is per username and address: one username can be guessed from many addresses (owner-accepted trade-off)
*High · Confirmed · BR-02 Login lockout (owner decision 8 Dec 2026: per username and address, to stop one stranger locking out the owner) · api · `apps/server/src/accounts.ts:126`*

**Impact:** An attacker who rotates source addresses can make unlimited password guesses against one known account. The owner has accepted this so that a stranger cannot lock the owner out. Residual risk stays with the owner and the security role.
**Expected:** Owner-accepted design (per username and address).  
**Actual:** As designed; cross-address guessing is not limited.

**Steps to reproduce:**
1. Create a synthetic account victim_rot on a local server.
2. From address A send 5 wrong passwords for victim_rot (401 each).
3. From address B send one more wrong password for victim_rot.
4. Observe 401, not 429: the accepted trade-off.

**Evidence:**
```
Code at main counts one key per attempt: ua:<username>|ip:<address> (accounts.ts:126). Probe BR-02 (characterisation, passes) shows 5 wrong passwords from address A followed by a 6th from address B returns 401. The owner recorded this as kept as fixed on 8 Dec 2026, after the username-key option was considered and not used.
```

**Fix (S):** Accepted (owner). If the owner reverses the decision: add a u:<username> key to the check at accounts.ts:126 with a higher threshold than the pair key, and flip BR-02 to expect 429. Correct README.md:22 in either case.
**Test:** `.assurance/20261208-2338/tests/business/business-rules.test.ts` (passing)
**Also at:** `apps/server/src/accounts.ts:125 (comment: a lock is per username and address, QA-007)`, `apps/server/src/security/login-limiter.test.ts:63 (asserts 401 from a second address after 6 failures: the accepted design)`, `README.md:22 ('Five failed sign-ins for a username or an IP ... refused'): Low doc drift, the code has no IP-only and no username-only limit`

### BIZ-004 — Delete my data left username and IP rows for login limiting (re-verified fixed)
*High · Confirmed · BR-20 Delete my data (scope) / privacy · api · `apps/server/src/accounts.ts:183`*

**Impact:** Deleting an account no longer leaves a long-lived username and IP record in the database.
**Expected:** No personal login record remains after the window.  
**Actual:** Counters are time-limited; no D1 row.

**Steps to reproduce:**
1. Fail sign-in twice for a synthetic account, then delete my data.
2. Check D1 for login rows: none in the table; counters expire within 15 minutes.

**Evidence:**
```
login_attempts is dropped (0013). Failure counters live in the LIMITER Durable Object and are deleted by its alarm when the 15-minute window ends (login-limiter.ts:54-56). delete-login-rows.test.ts passes (1 test). Residual: a key stays up to 15 minutes after the last failure. Workers logs and Amplitude retention remain owner checks (not code-reviewed here).
```

**Fix (S):** Owner to confirm the 15-minute residual is acceptable and that the FAQ and in-app copy match (landing.tsx:62 and :103).
**Test:** `apps/server/src/security/delete-login-rows.test.ts` (passing)
**Also at:** `apps/server/migrations/0013_drop_login_attempts.sql (table dropped)`, `apps/server/src/login-limiter.ts:53-55 (counter objects delete themselves when the window ends)`

### LEAD-001 — Any socket can take host from an empty or dropped host seat, then read the host view and kick players (compound: SEC-018 + ARCH-004 + SEC-017)
*High · Confirmed · OWASP A01 Broken Access Control · web · `apps/server/src/room.ts:460`*

**Impact:** Any visitor with the room code can read the host view of a running game and, when the host seat is empty or dropped, take the host role and remove players.
**Expected:** Only the host screen receives the host view, and only the account that held the host role can take it back.  
**Actual:** Any screen socket receives the host view. Any socket can claim an empty or dropped host seat.

**Steps to reproduce:**
1. Start a game in a room with 3 players
2. From a second device, open the room and send a watch message with a random token
3. Observe a hostView payload on the watching socket
4. Drop the host TV, then send watch with claimHost:true from another socket
5. Observe that the socket now holds the host role and can kick

**Evidence:**
```
Chain traced in code: a watch message with any fresh token sets screen:true (ARCH-004 path) and receives hostViewOf (hidden host view). A guest-opened TV whose host dropped, or an empty host seat, can be claimed with claimHost (SEC-018). The claimant then sends kick (SEC-018) against players.
```

**Fix (S):** Give the host view only when the screen token equals lobby.hostId. Require the original host account to reclaim the host seat. Add tests for both paths.
**Test:** `apps/server/src/security/lead-001-host-takeover.test.ts` (passing)
**Also at:** `apps/server/src/room.ts:285-292 (viewFor gives hostViewOf to any screen socket)`, `apps/server/src/room.ts:462-478 (claimHost after a drop)`

### OPS-001 — No CI pipeline: nothing runs the root ci script on PRs or main
*High · Confirmed · CI/CD gates · infra · `package.json:13`*

**Impact:** Nothing blocks a failing test, a type error or a committed secret from reaching production. Deploys are manual commands run from a developer machine (README Deploy section), so the only gate is the person deploying.
**Expected:** A PR and main pipeline runs typecheck, unit tests, check:design, browser tests and a secret scan; deploy runs only from a protected branch.  
**Actual:** No pipeline exists. The root ci script is never executed.

**Steps to reproduce:**
1. List the repo root and confirm there is no .github directory.
2. Run git ls-files | grep -i workflow and observe no output.
3. Search the repo for 'pnpm ci' and observe no caller.
4. Open a pull request and observe that no status check runs.

**Evidence:**
```
ci.yml: runs on pull_request and on push to main; permissions contents: read; actions pinned to commit SHAs; the step runs `pnpm run ci`. deploy.yml: job uses environment: production, runs on a successful ci workflow_run on main or on workflow_dispatch. The repo shows no required-reviewer rule. deploy.yml's header says a reviewer approves before secrets are released, which the owner's note says the plan does not allow.
```

**Fix (M):** Add .github/workflows/ci.yml triggered on pull_request and push to main. Use permissions contents: read, pin actions by commit SHA, run pnpm install --frozen-lockfile then pnpm ci. Add a separate deploy job behind a protected GitHub environment with required reviewers.
**Test:** `.github/workflows/ci.yml` (passing)
**Also at:** `.github/workflows (directory absent)`

### OPS-002 — No documented or rehearsed rollback, and no staging environment
*High · Confirmed · Release/rollback · infra · `README.md:43`*

**Impact:** A bad release has no written way back. Migrations run first against live data and cannot be reversed by a single command, so a faulty deploy can leave the database ahead of the code. Every change reaches live users before any staging check.
**Expected:** Documented rollback for the Worker, Pages and D1 (expand-only migrations before code), a staging Worker with its own D1 database, and a rollback rehearsed within the last 90 days.  
**Actual:** None of these exist in the repo docs or config.

**Steps to reproduce:**
1. Read README.md section 'Deploy (live: pingoapp.me)'.
2. Search README.md and docs/ for 'rollback' and 'staging' and observe no procedure.
3. Read apps/server/wrangler.toml and observe no [env.staging] block.

**Evidence:**
```
runbook.md: rollback steps for Worker, Pages and D1; staging Worker and database named (pingo-server-staging, pingo-db-staging). runbook.md section 'Rehearsal': 'Not yet done'. deploy.yml has no staging job.
```

**Fix (M):** Add [env.staging] with a separate D1 database and Worker name. Document Worker rollback (wrangler rollback to a recorded version id), Pages rollback (previous deployment in the Pages dashboard), and the rule that migrations ship expand-only before code. Record last-known-good version ids in docs/PROGRESS.md before each deploy. Rehearse once on staging.
**Test:** `docs/runbook.md` (passing)
**Also at:** `apps/server/wrangler.toml (single environment, no [env.staging] block)`, `docs/PROGRESS.md (deploys recorded by commit id only)`

### OPS-004 — No backup or restore procedure; D1 Time Travel window (7 days on Free) is undocumented
*High · Confirmed · Backup/restore · infra · `README.md:43`*

**Impact:** A bad migration, a faulty bulk delete or a wrong UPDATE on live accounts can destroy accounts, sessions and saved-game history with no documented route back. No RPO or RTO has been agreed, and no restore has ever been tested.
**Expected:** Documented backup and restore: record a Time Travel bookmark before each migration, schedule exports to owner-controlled storage, run one restore drill into staging with a recorded time, and state RPO and RTO.  
**Actual:** None documented. No drill recorded.

**Steps to reproduce:**
1. Run grep -rniE 'backup|restore|time travel' README.md docs PLAN.md.
2. Observe no procedure hits.
3. Read the Deploy section and observe no bookmark or export step before the remote migration.

**Evidence:**
```
runbook.md: Time Travel bookmark and restore steps; export command; RPO 24 h and RTO 4 h (owner decision, 4 Dec); staging Time Travel drill recorded 4 Dec. export.yml runs a weekly export. README.md 'Backup and restore' says RPO and RTO are 'not measured yet'. A restore from an export has not been drilled.
```

**Fix (S):** Add a 'Backup and restore' section to README: capture the Time Travel bookmark (wrangler d1 time-travel info) before migrations, export weekly with wrangler d1 export to owner storage, rehearse a restore into staging and record the duration. Owner sets RPO (for example 24 h) and RTO.
**Test:** `docs/runbook.md (drill result)` (passing)
**Also at:** `apps/server/wrangler.toml [[d1_databases]] pingo-db`

### OPS-008 — Delete my data is incomplete: rate-limit rows, live room state and open sockets keep the account's data
*High · Confirmed · Privacy / data deletion · all · `apps/server/src/accounts.ts:183`*

**Impact:** Personal data (username, display name, link to the account) remains after the user is told deletion removes everything. This is a privacy and store-review exposure, since the mobile release plan requires a working delete-my-data option.
**Expected:** Everything tied to the account is removed or anonymised in D1, Durable Object state and rate-limit tables, open sockets are closed, and the exceptions (shared game names, backup retention) are stated to the user.  
**Actual:** Rate-limit rows keep the username, room state keeps userId and name, live sockets keep playing, and the copy overstates the deletion.

**Steps to reproduce:**
1. On localhost only, register a synthetic user and sign in.
2. Make one failed login for another synthetic account from the same IP, so login_attempts gets rows.
3. Join a room with the synthetic user.
4. POST /api/account/delete with body {"confirm":"DELETE"}.
5. Run SELECT key FROM login_attempts and observe the username inside the key.
6. Inspect the room's Durable Object storage (wrangler dev --persist-to scratch dir) and observe the lobby still lists the userId and name.

**Evidence:**
```
accounts.ts deleteAccount: rewrites players_json, forgets the account in each room (room.ts forget()), resets the login counter, deletes room_members, seen_games, seen_questions, sessions and the user row in one batch.
```

**Fix (M):** In deleteAccount, delete login_attempts rows whose key starts with 'u:' plus the lowercase username and '|' (use substr, not LIKE, because underscores are wildcards). Notify each room the user joined to remove the player and close their sockets (store room codes per user). Update the landing FAQ and APP-SPEC to list exceptions and the 7-day Time Travel window.
**Test:** `apps/server/src/security/forget-user.test.ts` (none)
**Also at:** `apps/server/src/accounts.ts:191-195 (batch omits login_attempts)`, `apps/server/src/room.ts:105 (room storage keeps player userId and name until the room is reopened)`, `apps/server/src/index.ts (/ws auth is checked only at upgrade)`, `apps/web/src/landing.tsx:103 ('You can delete everything from the home screen')`, `docs/APP-SPEC.md:24 (still says account deletion is not built)`

### OPS-011 — No server logs, error tracking, uptime monitor or alerts; failures are invisible to the owner
*High · Confirmed · Observability · infra · `apps/server/wrangler.toml:1`*

**Impact:** When sign-in, room join or game saving breaks, nobody is told and there is no record of the cause. Users find the failure first.
**Expected:** Workers Logs enabled with structured logs (route, status, error name; never cookies, emails or usernames), an uptime monitor on /api/health that alerts the owner, and a 5xx-rate alert with a runbook.  
**Actual:** None of these.

**Steps to reproduce:**
1. grep -rn 'console\.' apps/server/src (no hits outside tests).
2. Read wrangler.toml and observe no [observability] block.
3. Read index.ts and observe no catch around the handler.

**Evidence:**
```
wrangler.toml [observability] enabled = true. index.ts:83-95 logs one JSON line per unhandled error (route, method, error name, request id). uptime.yml calls /api/health every 15 minutes and fails the run on error.
```

**Fix (S):** Add [observability] enabled = true to wrangler.toml. Wrap the fetch handler in try/catch that logs { route, status, errName } and returns a JSON error. Configure one free uptime monitor on /api/health with the owner as the alert destination.
**Test:** `apps/server/src/observability.test.ts` (none)
**Also at:** `apps/server/src/index.ts (no try/catch around the fetch handler)`, `apps/server/src (no console, logger or error-tracker calls outside tests)`

### PERF-001 — Landing page JavaScript is 365 KB gzip against a 170 KB budget (2.1x): one eager chunk holds every game screen
*High · Confirmed · Web bundle budget (budgets.md: JS shipped per route ≤170 KB gzip; finding at 350 KB) · web · `apps/web/src/games.tsx:1`*

**Impact:** Every visitor, including someone who only opens the landing page to join a room, downloads and parses about 2x the budget before the first game screen renders. On a cheap Android over 4G, this is the largest single contributor to slow first paint and LCP (2.9 s against a 2.5 s target, measured with the analytics hosts blocked; the real figure is likely higher).
**Expected:** Landing page JS ≤ 170 KB gzip; game screens loaded when a game starts  
**Actual:** 365 KB gzip JS on the landing page, all game code in one chunk

**Steps to reproduce:**
1. cd apps/web && npx vite build --outDir <scratch> --emptyOutDir
2. Serve the build on localhost (vite preview --outDir <scratch>)
3. Open http://localhost:4173/ in Chromium with Slow 4G + 4x CPU throttle, mobile viewport
4. Read the JS transferred from resource timing (script/.js entries)
5. Observe about 365 KB gzip of JS on one entry chunk, against a 170 KB budget

**Evidence:**
```
Production build (vite build, 2026-12-01): index-*.js 1,261.89 kB raw / 369.72 kB gzip, one entry chunk. Playwright, mobile 390x844 Chromium, Slow 4G (1.6 Mbps down, 150 ms RTT), 4x CPU, median of 3: 364.7 kB JS transferred, 543 kB total, LCP 2,864 ms, FCP 2,544 ms. Source: games.tsx imports all 17 game phone and TV screens statically (lines 1-30). esbuild breakdown: game code, question banks and Amplitude SDK all sit in the entry chunk. Pass 2 build (2026-12-01 01:59 listing): index entry 368,845 B gzip; rrweb chunks 58,826 + 42,009 B gzip; total JS gzip if all load at start about 480 KB. React.lazy and dynamic import(): 0 uses in apps/web/src. RETEST 8 Dec 2026 (main bb7e1b4, vite build to scratch): entry index chunk 547,330 B raw / 125,567 B gzip (gzip -9) = 125.6 kB gzip, under the 170 kB budget. Game screens and word-chain are lazy chunks. Evidence: .assurance/20261208-2338/evidence/perf/web-build-sizes.txt. Not re-run: Playwright Slow 4G LCP (no browser run in this pass).
```

**Fix (M):** Route-level code splitting: replace the static imports in games.tsx with React.lazy(() => import(...)) per game screen, so each game loads on demand. Then split the question banks (PERF-002) and make the Amplitude init non-blocking. Re-measure after each step.
**Test:** `apps/web/src/lib/analytics.test.ts` (passing)
**Also at:** `apps/web/src/App.tsx:10`, `apps/web/src/main.tsx:9-17`

### QA-016 — Sign-in lock is per username and address, so rotating addresses guesses one account's password with no username-wide limit
*High · Confirmed · OWASP A07 Identification and Authentication Failures (online password guessing); functional account access · api · `apps/server/src/accounts.ts:122`*

**Impact:** Anyone can try an unlimited number of passwords against one known username by changing the source address. Each address gets 5 tries per 15 minutes, so a small pool of addresses or a mobile network is enough. A player's account, saved game history and seen-question marks can be taken over. Also it is an unauthenticated endpoint, which raises the severity one level.
**Expected:** A username-wide limit applies whatever the address, so one username cannot be guessed without limit. The per-address lock stays for ordinary typos.  
**Actual:** No 429 for one username across 60 addresses; the per-address key is the only limit.

**Steps to reproduce:**
1. Sign up as ali_01 with password secret123 from any address.
2. From address 1, send POST /api/auth/login with username ali_01 and a wrong password, five times (each returns 401).
3. Change the source address (cf-connecting-ip) to address 2 and repeat; continue through 60 addresses.
4. Observe every response is 401 wrong_credentials and none is 429 too_many_attempts.
5. Send the correct password from a new address: it signs in.

**Evidence:**
```
New test apps/server/src/accounts.qa-run2.assurance.test.ts 'a username-wide backstop stops guessing that rotates addresses': register ali_01 -> 201; 60 wrong-password sign-ins for ali_01 from 60 different cf-connecting-ip values -> all 401 (wrong_credentials), none 429. Keys per attempt: only `ua:<username>|ip:<address>`.
```

**Fix (S):** Add a third, username-only counter (`u:<username>`) with a higher threshold (QA-003 proposed 50 failures in the window) and check it with the per-address key before the password check. Keep the owner unlock resetting both. Security should set the threshold.
**Test:** `apps/server/src/security/username-backstop.test.ts` (passing)
**Also at:** `apps/server/src/accounts.ts:126-128 (only key is `ua:<username>|ip:<address>`; the lock check reserves that one key)`, `commit 7c7e59e (QA-007 fix) removed the username-wide key that QA-003 and QA-008 asked to keep as a backstop`, `relates to QA-003 and QA-008 (same design, opposite concern)`

### SEC-001 — Any signed-in socket can send watch and become a host screen: host commands, game start/end and kicks are accepted from a seated phone or a stranger
*High · Confirmed · OWASP A01 Broken Access Control; API5:2023 BFLA; CWE-285; ASVS V4.2.1 · backend · `apps/server/src/room.ts:262`*

**Impact:** Any registered account that knows a room code can end a live game, start games, and kick players, including by claiming a seated player's account id. Players in a party game lose their game; the host's TV view is exposed to a non-host.
**Expected:** endGame and host commands refused with not_allowed unless the sender is the room creator's account; playerId never taken from a client message  
**Actual:** endGame accepted from a watch socket; host kick accepted when the watch token equals the host's account id

**Steps to reproduce:**
1. Account A opens /host/CODE on a TV, creating room CODE with watch claimHost=true
2. Account B signs in and opens WS /ws/CODE
3. B sends {"type":"watch","token":"<any uuid>"} then {"type":"endGame"}
4. Observe: no not_allowed error and the running game ends for everyone (test case 2 in room-watch-host.test.ts)
5. B sends watch with token = A's account id (visible in lobby broadcasts) then host kick of another player
6. Observe: the other player receives kicked (test case 3)

**Evidence:**
```
room.ts:262 stores {playerId: msg.token, screen: true} for any watch message; room.ts:270 treats any screen socket as host. The code comment says phones can never host, which this path contradicts. Proof: tests/room-watch-host.test.ts: 2 of 3 cases fail; the control (creator TV ends game) passes.
```

**Fix (M):** Record the creator's server-verified account id (att.userId) when the TV first claims host. Grant host only when att.userId equals that id. Set watch attachments to {playerId:null, screen:true, userId} for viewing; never take playerId from a client token. Stop joinLobby from making a rejoining player host when hostId is null.
**Test:** `apps/server/src/security/room-watch-host.test.ts` (passing)
**Also at:** `apps/server/src/room.ts:270 (isHost = !!att.screen; watch-token host grant)`, `apps/server/src/room.ts:254-258 (claimHost with client token when host is absent or disconnected)`, `packages/engine/src/lobby.ts joinLobby: a new or rejoining player becomes host when hostId is null (see SEC-018)`, `ARCH-016 (architecture role, same root cause)`

### SEC-003 — Login rate limit is check-then-write, so parallel guesses are all checked
*High · Confirmed · OWASP A07 Identification and Authentication Failures; CWE-362; CWE-307; ASVS V2.2.1 · backend · `apps/server/src/accounts.ts:92`*

**Impact:** The 5-per-15-minutes guess limit does not hold under concurrency, so a burst of parallel guesses against one account is fully checked. Password guessing is limited only by sequential retries.
**Expected:** At most 5 guesses are checked in the window; later ones get 429  
**Actual:** All parallel guesses are checked

**Steps to reproduce:**
1. Send 10 POST /api/auth/login in parallel for one username with wrong passwords
2. Observe 10 x 401 and no 429 (test SEC-003)

**Evidence:**
```
accounts.ts:128 reserves the attempt (login-limiter.ts reserveAttempt, one Durable Object per key) before PBKDF2 runs. Ten parallel wrong guesses: at least five are refused (retest case in tests/security/sec-016-login-spray.test.ts passes; in-repo login-limiter.test.ts SEC-003 case passes).
```

**Fix (S):** Reserve the attempt before verifying: one atomic INSERT ... ON CONFLICT DO UPDATE ... RETURNING that increments and returns the count; refuse over MAX_FAILS before running PBKDF2; clear on success.
**Test:** `apps/server/src/security/login-limiter.test.ts` (passing)
**Also at:** `apps/server/src/accounts.ts:128 (reserveAttempt before verifyPassword)`

### SEC-012 — A logged-in stranger can take a seated player's seat with watch then join, and then receives that player's secret role
*High · Confirmed · OWASP A01 Broken Access Control; API1:2023 BOLA; CWE-639; CWE-200 (hidden information); ASVS V4.2.1 · backend · `apps/server/src/room.ts:262`*

**Impact:** Any signed-in player can read another player's private role (Secret Hitler, Mafia, Dakheel and others) and act as that player, breaking the referee rule in CLAUDE.md that a player must never receive another player's role, hand or vote.
**Expected:** Stranger refused or kept on a spectator view; victim's role never sent to any other socket  
**Actual:** Stranger gets the victim's seat and secret role

**Steps to reproduce:**
1. Five accounts join a room; the host starts Secret Hitler
2. Stranger account opens WS /ws/CODE and sends watch with token = vict…(6)'s account id (from lobby broadcast)
3. Stranger sends join with name 'Xyz' and token = vict…(6)'s account id
4. Observe hello with victim id and rejoined true, then a game view with me.role for the victim (test case 2)

**Evidence:**
```
watch sets the attachment without userId; join then uses the client-supplied token. Proof: tests/security/seat-takeover-hidden-role.test.ts case 2 fails. Stranger receives hello {playerId: victim, rejoined: true} and a game view with me.id = victim and me.role = a secret role. Control case: the victim's own socket receives its own role.
```

**Fix (M):** Never take a player id from a client message. Use only the server-verified att.userId for seat identity; keep watch sockets out of the seat path (playerId null) and make join refuse ids not bound to the same userId. Hide other players' account ids from lobby broadcasts (use seat numbers or per-room display ids).
**Test:** `apps/server/src/security/seat-takeover-hidden-role.test.ts` (passing)
**Also at:** `apps/server/src/room.ts:463 (watch refuses ids in the current lobby only; see SEC-017 for a removed player's id)`, `apps/server/src/room.ts:358-360 (transition: a seat from before resume secrets is claimable once by its public id; residual, see note)`, `apps/server/src/room.ts:438 (join refuses an account seat id from a guest socket)`

### SEC-013 — Amplitude session replay records 100% of sessions with plain text (player names, game text) and autocapture is on, with no consent step found
*High · Confirmed · OWASP A02 Cryptographic/Data Exposure (privacy); GDPR Art. 6/7 analogue; CWE-359 · web · `apps/web/src/main.tsx:21`*

**Impact:** Display names, room content, and any text on screen (for example a Secret Hitler role or a Charades word shown on a phone) can be sent to a third-party analytics vendor for every session, without a stated consent step.
**Expected:** Session replay off or sampled, text masked (conservative) by default, autocapture limited, consent recorded before analytics starts  
**Actual:** sampleRate 1, default medium mask (text visible), autocapture on, no consent gate found

**Steps to reproduce:**
1. Code review: open apps/web/src/main.tsx and the session replay config
2. On a local build only, with a dummy key and no network to the vendor, confirm the config object passed to initAll
3. Confirm the library default mask level in node_modules (session-replay-browser lib source map)

**Evidence:**
```
apps/web/src/main.tsx:18 comment and config: session replay off, autocapture off (SEC-013 fix). analytics.test.ts checks the consent gate (7 cases).
```

**Fix (S):** Set defaultMaskLevel to conservative and a lower sampleRate, or remove session replay; set autocapture off; add a consent step for analytics; document the vendor in the privacy page (currently a placeholder href="#" in landing.tsx).
**Test:** `apps/web/src/lib/analytics.test.ts` (passing)
**Also at:** `apps/web/src/landing.tsx:2 (track import)`

### SEC-016 — No per-address limit on sign-in across usernames: one address can try one password against many accounts
*High · Confirmed · OWASP A07 Identification and Authentication Failures; API4:2023; CWE-307; ASVS V2.2.1 · backend · `apps/server/src/accounts.ts:126`*

**Impact:** Usernames are public (lobby broadcasts and saved-game history show names). One common password tried once per account from one address takes over any account that uses it. Accounts hold personal data (saved game history, display names). Only weak passwords are exposed (minimum 8 characters with one digit), so this is most likely for common choices.
**Expected:** An address that makes many failed sign-ins across usernames is refused for a while (for example 20 failures per 15 minutes), and a success does not reset that budget  
**Actual:** Every guess across 30 usernames is checked and returns 401

**Steps to reproduce:**
1. Choose 30 usernames that exist or do not exist (for example names seen in a lobby)
2. From one address, POST /api/auth/login for each username with the same password, one request each
3. Observe 401 wrong_credentials for every request and no 429 too_many_attempts
4. Control: send six wrong guesses for one username from that address; the sixth returns 429

**Evidence:**
```
accounts.ts:126 limits each (username, address) pair to five failures per 15 minutes. There is no key for the address alone, so a spray is not limited. Test tests/security/sec-016-login-spray.test.ts: 30 different usernames from one address, each with one wrong guess: 30 x 401, no 429. Control: the sixth wrong guess for one username is 429.
```

**Fix (S):** Count distinct usernames that fail from one address (the spray signature: many names with about one try each). Refuse further sign-ins from that address for a window once the count passes a threshold (suggested: 25 distinct failing usernames per hour; the owner sets the number). A party on one Wi-Fi network mistyping passwords stays below it, because each person fails only once or twice. Do not let a success reset the count (SEC-015). Same owner decision as SEC-002 (username-wide backstop).
**Test:** `apps/server/src/security/username-backstop.test.ts` (passing)
**Also at:** `apps/server/src/login-limiter.ts (reserveAttempt keys; no address-wide key)`, `apps/server/src/accounts.ts:128`, `SEC-002 (per-address fix; same keying decision)`, `tests/business/business-rules.test.ts BR-02 (username-wide expectation, failing)`, `apps/server/src/accounts.qa-run2.assurance.test.ts QA-016 (username-wide expectation, failing; untracked file from the QA role)`

### A11Y-001 — Arabic (default): scale target and team markers are mirrored relative to the words on the line
*High · Likely · RTL mirroring / WCAG 2.2 1.3.2 Meaningful Sequence (A) · web · `apps/web/src/scale.tsx:16`*

**Impact:** In the default Arabic UI, the reveal shows the secret target and each team's guess on the wrong side of the line. Players and the host read the result wrong, which changes who wins the round. Affects every Arabic player of The Scale.
**Expected:** Marker at 0% sits under words[0] in both directions (logical start in RTL).  
**Actual:** Markers use physical left, the word row uses flex order, so in RTL the two disagree.

**Steps to reproduce:**
1. Open the app in Arabic (default) and start The Scale with at least 3 players, one as the giver.
2. Give a clue and let both teams place markers, then reach the reveal stage on the TV.
3. Note which word is on the right of the line (the word from spectrum.ar[0]).
4. Compare with the marker for the secret target: it sits at the physical left end of the track, which is under the other word.
5. Expected: the target and markers sit under the word they belong to (0% under the word on the right in RTL). Actual: they sit mirrored.

**Evidence:**
```
.scale-words is display:flex with space-between, so in dir=rtl the first word (words[0], the 0% end) renders on the RIGHT. Each marker is positioned with a physical `left: ${at}%` (scale.tsx:19), so the 0% marker renders on the LEFT. The target and team marks therefore sit at the mirror position of the word they describe in Arabic. The English build is not affected. Code trace only; not rendered.
```

**Fix (S):** Use logical positioning: put the track in a dir-aware container and position markers with inset-inline-start (or flip the percentage when dir=rtl). Keep the range input and the word row in the same direction so they agree. Add a dir=rtl unit test for the marker position.
**Test:** `apps/web/src/scale.test.tsx` (passing)
**Also at:** `apps/web/src/scale.tsx:19 (marker left: %)`, `apps/web/src/scale.tsx:106-121 (phone line and word row)`, `apps/web/src/index.css:241-243 (.scale-words flex, .scale-track relative, .scale-mark)`

### ARCH-004 — Any socket can become a 'screen' with a self-chosen watch token and receive the running game's host view; the ARCH-004 fix covers only the no-watch path
*High · Likely · ISO 25010 Security (Confidentiality), design · backend · `apps/server/src/room.ts:290`*

**Impact:** Safety of the whole system depends on every hostView being safe. A future host view that includes one hidden field (a role, a secret word, a vote) would be sent to any signed-in socket that connects to the code without joining. The PLAN and CLAUDE rules require that tests prove a player cannot receive another player's hidden data, and the routing that decides it is untested.
**Expected:** An unseated socket gets a public minimal view with no hidden fields. Only the TV/host screen gets the host view.  
**Actual:** An unseated socket gets the full host view of the running game.

**Steps to reproduce:**
1. Owner account creates a room and sends claimHost watch from its TV; a second account joins as a phone and the owner starts a game (any game with hidden host fields).
2. A third signed-in account (never joined) opens a WebSocket to /ws/<CODE>.
3. It sends {"type":"watch","token":"<new random UUID>"}. The token is not a seated player id, so the watch is accepted.
4. Expected: no game view (only the lobby), as ARCH-004 requires. Actual per code: the next 'room' message carries view = hostViewOf(game) because att.screen is true.
5. Check the view for hidden fields with the game's host view (for example a role, a hand or a word not yet revealed).

**Evidence:**
```
room.ts:460-478: a 'watch' message sets attachment screen:true for any token that is not a seated player id; no screen secret is checked (the shared schema only checks the token is a UUID, packages/shared/src/index.ts:23). room.ts:285-292 viewFor: 'return att.screen ? hostViewOf(game) : playerViewOf(...)', so the watcher gets the host view. The unseated guard at room.ts:288 only applies when att.screen is false. The test apps/server/src/security/unseated-view.test.ts covers a signed-in or guest socket that does not send watch, and a TV that sent watch with claimHost; no test sends watch with a fresh token. Host views of Mafia, Al-Dakheel, Charades and Cipher hide secrets until reveal (earlier read); the other games' host views were not traced in this run. Dakheel playerView returns hostView for non-players (packages/games/dakheel/src/index.ts:172), a second route to the host view.
```

**Fix (S):** Mint a screen secret when the room is created, held by the TV only; accept screen:true on 'watch' only when the secret matches (or the socket was the TV that created the room). In viewFor, give a non-verified screen the public view. Add the watch-path test to unseated-view.test.ts. The security role should trace each game's hostView for hidden fields.
**Test:** `apps/server/src/security/unseated-view.test.ts; apps/server/src/security/lead-001-host-takeover.test.ts (watch path)` (partial)
**Also at:** `apps/server/src/room.ts:215-225 (broadcast sends viewFor to every socket, including unjoined ones)`, `packages/games/dakheel/src/index.ts:170-172 (playerView returns hostView for non-players)`

### ARCH-016 — A socket can claim the TV role with a client-chosen token and then act as host or as another player
*High · Likely · ISO 25010 Security (Authorisation); PLAN 9.1 single can() check · backend · `apps/server/src/room.ts:262`*

**Impact:** Any logged-in user who knows a room code can start or end games, pass host-only game actions, and act as another seated player (votes, answers) by sending 'watch' with that player's playerId, which every member receives in the lobby message. Room-level control is decided by a flag the client sets.
**Expected:** Only the TV screen or the room host can start/end a game and act with host rights; a phone acts only as its own seat.  
**Actual:** A phone that sends {type:'watch', token:<any uuid>} gets screen:true, so isHost is true and playerId is the chosen token; start, endGame and host-only actions are then accepted.

**Steps to reproduce:**
1. Account A joins room CODE as a phone and becomes host (join, then start is allowed).
2. Account B logs in and joins the same room with join.
3. Account B sends {"type":"watch","token":"<uuid of account A's playerId, visible in the lobby message>"} with no claimHost.
4. Account B sends {"type":"start","game":"fiveRight","config":{}}.
5. Expected: error not_allowed (B is not host). Actual per code path: game starts, because isHost is true and playerId is A's.

**Evidence:**
```
room.ts:262 ws.serializeAttachment({ playerId: msg.token, screen: true }) for any 'watch' message; room.ts:270 isHost = !!att.screen || canHostCommand(...); the token is only checked as a UUID (packages/shared/src/index.ts:18). Lobby broadcast sends every playerId to every socket (room.ts:219; shared index.ts:29).
```

**Fix (M):** Give the TV an unguessable screen secret issued at room creation and check it on 'watch'; never accept a playerId in 'watch' that the socket did not get from 'join'; route every privilege check through one can(actor, command, room) function as PLAN 9.1 asks.
**Test:** `apps/server/src/security/room-watch-host.test.ts` (passing)
**Also at:** `apps/server/src/room.ts:270 (isHost short-circuit)`, `apps/server/src/room.ts:287 (start)`, `apps/server/src/room.ts:372 (endGame)`, `apps/server/src/room.ts:380-448 (action uses att.playerId)`, `packages/shared/src/index.ts:17-18 (watch schema)`

### OPS-018 — Unauthenticated failed-login traffic writes to D1 on every attempt and can exhaust the free daily write quota
*High · Likely · Availability / free-tier limits · api · `apps/server/src/accounts.ts:169`*

**Impact:** An unauthenticated caller can make every D1-backed feature fail for the rest of the UTC day (sign-in, game start, game-end saves, the health check), without guessing any password. Rooms can still be joined until a game uses D1.
**Expected:** Failed-login abuse is throttled at the edge before it reaches D1, and attempt counters do not cost a D1 write per attempt, so one client cannot exhaust the daily quota.  
**Actual:** Every attempt writes to D1.

**Steps to reproduce:**
1. Code level only (no load test approved).
2. Read accounts.ts isLocked and recordFailure and count the writes per failed attempt.
3. Confirm the login route has no CAPTCHA or edge rate rule in the repo.
4. Check the D1 free-plan daily write limit in the Cloudflare docs cited in references.

**Evidence:**
```
accounts.ts login: reserveAttempt through the LIMITER Durable Object runs before any D1 read or write. wrangler.toml: LIMITER binding with migration v2. Failed sign-ins no longer write D1; 0013 drops login_attempts.
```

**Fix (M):** Add a Cloudflare rate-limiting rule on POST /api/auth/login per IP (check the free-plan allowance in the dashboard), and/or move attempt counters into a Durable Object so failed logins cost no D1 writes. Monitor daily D1 usage.
**Test:** `apps/server/src/security/login-limiter.test.ts` (none)
**Also at:** `apps/server/src/accounts.ts:160 (isLocked reads per attempt)`, `apps/server/src/accounts.ts:178 (clearFailures)`

### PERF-007 — Letters dictionary (276,246 words, 3.67 MB source) is built at module load in the Room Durable Object: about 100 ms init and about 40 MB heap per isolate on a 128 MB limit
*High · Likely · Worker start-up CPU and memory (Workers limits: 10 ms CPU per HTTP request on Free, 128 MB per isolate) · backend · `packages/games/letters/src/dictionary.ts:14`*

**Impact:** Every cold start of a room isolate spends about 100 ms of CPU (Node figure; workerd not measured) on the first request, which is above the 10 ms Free-plan CPU limit per request. Heap of about 40 MB shares the 128 MB isolate limit with the seen-jeem bank. Failure shows as slow or failed first requests to a room, which hits every game type that imports the Room module.
**Expected:** Cold-start CPU well under 10 ms; dictionary loaded lazily or only for letters games  
**Actual:** About 100 ms of module init in Node on every new isolate, 40 MB of heap held for all rooms

**Steps to reproduce:**
1. Run esbuild on apps/server/src/index.ts (minify, worker conditions) and note 10.6 MB output
2. Load the bundle in workerd or wrangler dev (not done: needs approval to start services)
3. Measure first-request CPU time on a cold isolate and compare with the 10 ms limit

**Evidence:**
```
Line 14: export const DICTIONARY = new Set([...STARTER_WORDS, ...ARABIC_WORDS_RAW.split("\n").filter(Boolean)]); runs on import. Node 24 on this Mac: module init 171, 108, 94 ms; heap 44.8 MB after init. esbuild Worker bundle 10.6 MB minified, 927 KB gzip; dictionary alone 751 KB gzip. Workers Free limits (fetched this pass): 10 ms CPU per HTTP request, 128 MB memory per isolate.
```

**Fix (M):** Load the dictionary lazily: move it to a separate module that the letters action path imports with a dynamic import() (or store it as a D1 table / R2 object checked per word). Keep the Set out of module scope. Re-measure cold-start CPU with wrangler dev before and after.
**Test:** `packages/games/letters/src/dictionary.test.ts` (passing)
**Also at:** `packages/games/letters/src/arabic-words-data.ts:2 (3.67 MB string literal)`, `packages/games/letters/src/index.ts:249 (re-exports DICTIONARY)`, `apps/server/src/room.ts:20 (import * as lt, so the module is always loaded)`

### PERF-018 — Delete my data fails for heavy accounts: it makes two D1 queries per finished game plus one Room call per room before the delete batch, which can exceed the Workers Free 50-subrequest limit
*High · Likely · Reliability: subrequest limit per request (Workers Free: 50 subrequests; D1 queries count) and fan-out loop (budgets: N+1 that scales with result size is a finding) · backend · `apps/server/src/accounts.ts:226`*

**Impact:** An account that has played about 23 or more saved games cannot delete its data: the request fails and nothing is removed. Delete-my-data is a personal-data right, so the failure is serious for those users. Players who sign in often reach this in normal use.
**Expected:** Delete my data completes for any account size; the removal is one batch or a bounded number of statements independent of the number of games  
**Actual:** Sequential per-game queries before the delete; the request fails above about 23 saved games (derived, not executed)

**Steps to reproduce:**
1. Using a local stack (not run in this pass) with a test account, create 25 finished saved games for it (seed saved_games and saved_game_players rows through the test DB)
2. POST /api/account/delete with body {"confirm":"DELETE"} while signed in
3. Observe a 500 or Workers limit error, and that the users row still exists
4. Repeat with 20 games: expect success, which marks the threshold (about 23 games: 2 queries per game plus about 4 fixed, against the 50-query Free limit)

**Evidence:**
```
deleteAccount runs, in order: one SELECT of the user's saved_game_players rows; for EACH game a SELECT players_json and an UPDATE saved_games (two D1 queries per game, awaited one by one, lines 226-235); one SELECT of room_members; one env.ROOM fetch per room (lines 237-245); and only then the env.DB.batch that removes the user (lines 247-253). Cloudflare D1 limits page (read 8 Dec 2026): Free allows 50 queries per Worker invocation; a db.batch() counts as one query. The Workers limits page gives 50 subrequests per request and says D1 queries count toward it. Count for an account with G finished saved games and R rooms: about 2G + R + 4 before the batch, so the limit is reached near G = 23 games with no rooms. A throw inside the loop is not caught, so the request returns an error and the batch never runs. Not executed in workerd; derived from the code and the documented limit.
```

**Fix (S):** Replace the per-game loop with one statement inside the existing batch, placed before the unlink so the batch order is unchanged: UPDATE saved_games SET players_json = (SELECT json_group_array(CASE WHEN json_extract(value,'$.userId') = ?1 THEN json_set(value,'$.userId',NULL) ELSE json(value) END) FROM json_each(players_json)) WHERE id IN (SELECT saved_game_id FROM saved_game_players WHERE user_id = ?1). Checked on a scratch SQLite (8 Dec 2026): the players_json entry for the user becomes userId null and the other seat is unchanged. Add a test that deletes an account with 60 saved games and asserts success (not added in this pass).
**Test:** `apps/server/src/security/delete-query-count.test.ts` (passing)
**Also at:** `apps/server/src/accounts.ts:237-240 (one Room fetch per room_members row, before the batch)`, `apps/server/src/accounts.ts:247-253 (the delete batch runs only after both loops)`

### QA-007 — Players on one Wi-Fi network cannot all sign up: the 11th sign-up in an hour is refused
*High · Likely · Functional: sign-up for a group on shared network (core journey blocked for a group) · web · `apps/server/src/accounts.ts`*

**Impact:** A party in one room on one Wi-Fi network (one public address) cannot sign up its 11th player in an hour, and five mistyped passwords by anyone lock sign-in for that address. This blocks a whole group from the core journey.
**Expected:** A group on one network can sign up and sign in; limits target a single account or a brute-force attack, not a whole venue.  
**Actual:** 429 after the tenth sign-up from one address in an hour; a per-address lock after five failed sign-ins.

**Steps to reproduce:**
1. From one network, sign up 11 players (distinct usernames, valid passwords).
2. Observe the 11th sign-up returns 429 too_many_attempts.
3. Five wrong sign-in passwords from the same network: the correct password is then refused with 429 for 15 minutes.

**Evidence:**
```
Sign-up limit: 10 registrations per hour per address (REGISTER_LIMIT, added in 3cc42a1 for SEC-004). Browser suite on one address hit 429 after the tenth account. Playing needs a signed-in user at the room WebSocket (index.ts:46). Line number is approximate: check REGISTER_LIMIT in accounts.ts.
```

**Fix (S):** Owner decision needed. Options: raise the per-address sign-up cap well above a party size (for example 50 per hour); keep per-account and per-username-and-address limits for brute force; consider a free Turnstile check instead of an address-wide lock. Needs a failing unit test first.
**Test:** `apps/server/src/security/login-limiter.test.ts` (passing)
**Also at:** `apps/server/src/accounts.ts (login lock by IP, five failed sign-ins lock every account from that address for 15 minutes)`, `apps/server/src/index.ts:46 (room WebSocket requires a signed-in user, so guests need accounts to play)`

### ARCH-001 — A game's id is registered in about 13 files with no single source, so a new game touches all of them
*Medium · Confirmed · ISO 25010 Maintainability (Modifiability) · all · `apps/server/src/room.ts:29`*

**Impact:** Each new game or rename is a multi-file change with no compiler check that all lists agree. A missed list fails silently: the game is missing from the host picker, or missing from the start enum, or has no name in the chosen language. This slows every game release and every custom-games feature in PLAN section 9.
**Expected:** One typed registry of game ids drives the server enum, the web catalog and the picker, so a missing entry is a compile error  
**Actual:** Ids are hand-copied into at least 6 typed or data lists; they already drift (cover name answer-right for seenJeem, server-only mafiaApp)

**Fix (S):** Create one GAME_IDS const and GameId type in packages/shared, and a Record<GameId, ...> for each consumer (server registry, web catalog, i18n names, host settings). Missing keys then fail typecheck.
**Test:** `packages/shared/src/game-ids.test.ts; apps/web/src/lib/games-catalog.test.ts` (passing)
**Also at:** `packages/shared/src/index.ts:20 (start enum, 16 ids)`, `apps/web/src/lib/games-catalog.ts:4 (GameId union and GAMES list)`, `apps/web/src/games.tsx:1-40 (imports and per-game switch)`, `apps/web/src/landing.tsx`, `apps/web/src/lib/host-settings.json (1157 lines)`, `apps/web/src/lib/i18n.ts (game names)`, `apps/server/package.json and apps/web/package.json (one dependency per game)`

### ARCH-002 — Room still dispatches games by hand: a 559-line referee class with a residual per-game branch; the strangler adapter is only partly done
*Medium · Confirmed · ISO 25010 Maintainability (Modularity) · backend · `apps/server/src/room.ts:286`*

**Impact:** Each new game needs about 5 edits inside a 466-line class that also owns the lobby, expiry and history. Game-specific config parsing (int clamps, counts) lives in the referee, not with the rules, so it is hard to test and easy to get wrong. This is the main reason a growing team will collide in room.ts (14 commits touch it).
**Expected:** A GameModule interface (setup, act, playerView, hostView, isDone, usedKeys, configSchema). Room looks the module up once in the registry and calls the same methods for every game.  
**Actual:** Room has a separate branch per game for setup, act, view, done-check and used-keys, and each game has its own signature.

**Fix (M):** Define GameModule with one signature and adapt each existing game through a thin adapter (strangler). Move config parsing into each game's setup. Migrate one game per commit and delete the switches at the end.
**Test:** `apps/server/src/architecture-rules.test.ts` (passing)
**Also at:** `apps/server/src/room.ts:377-460 (action dispatch, 16 else-if branches of the same shape)`, `apps/server/src/room.ts:29-46 (Game union) and 59-70 (gameDone switch) and 144-164 (viewFor) and 190-203 (usedKeysOf)`, `packages/shared/src/index.ts:19 (comment says the game module validates its config)`

### ARCH-003 — View routing fails open: an unlisted game id is served Al-Dakheel's views
*Medium · Confirmed · ISO 25010 Security (Confidentiality), latent · backend · `apps/server/src/room.ts:163`*

**Impact:** Today every id has a branch, so no user sees this. The risk is the next game added: until its branch exists, its players receive the wrong view, and when hidden fields exist in another game's view they may be sent to the wrong audience. The failure is silent: nothing errors, history is not saved and questions repeat.
**Expected:** A new game with no branch fails loudly (compile error or thrown error) and never receives another game's view  
**Actual:** It receives dakheel's view. The default branch is not a deny.

**Fix (S):** Make the dispatch exhaustive: use switch with a never check on the game id, or the Record<GameId, GameModule> from ARCH-002. Until then, return a minimal public view for unknown ids and throw in tests.
**Test:** `none (propose apps/server/src/room-view.test.ts)` (none)
**Also at:** `apps/server/src/room.ts:59-70 (gameDone: unlisted id returns false, so the game is never saved to history)`, `apps/server/src/room.ts:190-203 (usedKeysOf: unlisted id returns [], so no seen marks are written)`

### ARCH-006 — Saved-game ownership is a JSON blob matched with LIKE, with no join table, foreign key or index
*Medium · Confirmed · Data model · backend · `apps/server/src/accounts.ts:31`*

**Impact:** The 'my games' list and account deletion scan the whole saved_games table, so their cost grows with every game ever played. Any per-account feature (friends' games, stats, a player's history across rooms) needs a rewrite of the data first. The LIKE coupling to JSON formatting is a silent break waiting to happen.
**Expected:** saved_game_players(saved_game_id, user_id NULL, name, seat) with an index on user_id and a foreign key to users  
**Actual:** User links live inside players_json and are found by substring match

**Fix (M):** Migration 0005 adds saved_game_players with an index on user_id. Dual-write from maybeFinish, backfill from players_json, switch the two readers, then drop the LIKE queries. Keep players_json for the display names.
**Test:** `apps/server/src/security/saved-games-table.test.ts` (passing)
**Also at:** `apps/server/src/accounts.ts:178-179 (deleteAccount scans the same way and rewrites every match)`, `apps/server/src/room.ts:180 (writes players_json with userId)`, `apps/server/migrations/0002_accounts.sql (saved_games.players_json)`

### ARCH-007 — Seen-question keys use three different identity schemes; some are English display text
*Medium · Confirmed · Data model (identity and lifecycle) · backend · `packages/games/five-right/src/index.ts:8`*

**Impact:** Editing an English prompt or word, which is a normal content fix, silently gives every player that item again: the 'no repeat' rule breaks for that item and the owner cannot tell. Editing an id-based item does not. The no-repeat rule is a stated product feature (PROGRESS.md).
**Expected:** Every content item has a stable id that is never derived from display text, and seen keys use it  
**Actual:** Two games key on English text, so content edits reset history

**Fix (M):** Add a stable id to every five-right prompt and one-hint word. Keep the English-derived key as an alias for one release so existing history still matches, then drop it. Add a test that bank ids are present and unique.
**Test:** `packages/games/five-right/src/bank-ids.test.ts; packages/games/one-hint/src/bank-ids.test.ts` (passing)
**Also at:** `packages/games/one-hint/src/index.ts:72 ("hint:" + w.en)`, `packages/games/board-quiz/src/index.ts:34 (stable q.id)`, `packages/games/seen-jeem/src/index.ts:503-508 (qid strings from the bank)`, `packages/games/fill-the-list/src/index.ts:53 ("list:" + id)`

### ARCH-009 — Web screen state is concentrated in two very large components; i18n is one 1,565-line file; all three are the most-changed files
*Medium · Confirmed · ISO 25010 Maintainability (Analysability) and state management · web · `apps/web/src/games.tsx:1`*

**Impact:** Every new game edits games.tsx and i18n.ts, so parallel work conflicts. The 54-hook component is hard to test in isolation (only Playwright reaches it). State for one game can leak into another's setup form. This is the web counterpart of ARCH-002.
**Expected:** Per-game setup and phone and table components live in one folder each and register through the GameModule; i18n split into namespaces; App holds routing only  
**Actual:** One host-picker component and one app component hold state for every game and screen

**Fix (M):** Move each game's setup form into apps/web/src/games/<id>/Setup.tsx and register it in the GameModule map. Split i18n into per-area files merged at build time. Keep a fitness check that every game id has a setup entry.
**Test:** `apps/web/src/game-screens.test.ts` (passing)
**Also at:** `apps/web/src/App.tsx (663 lines, 38 useState)`, `apps/web/src/lib/i18n.ts (1565 lines, touched in 44 of 111 commits)`, `apps/web/src/games.tsx (682 lines, 54 useState, touched in 42 commits)`

### BIZ-003 — Login lock on a shared network blocked every account on that address (re-verified fixed)
*Medium · Confirmed · BR-02 Login lockout · api · `apps/server/src/accounts.ts:126`*

**Impact:** Players on one venue Wi-Fi are no longer locked out together.
**Expected:** Other usernames on the same address keep signing in.  
**Actual:** Confirmed by test (login-limiter.test.ts:64).

**Fix (S):** None. Trade-off recorded in BIZ-002: the cross-address case is now open.
**Test:** `apps/server/src/security/login-limiter.test.ts` (passing)

### BIZ-005 — Saved history showed the raw id 'mafiaApp' for app-narrated Mafia (re-verified fixed; no test)
*Medium · Confirmed · UX heuristic (consistency, Arabic view) / BR-25 · web · `apps/web/src/screens/home.tsx:72`*

**Impact:** Players no longer see an internal id.
**Expected:** Mafia label.  
**Actual:** Mapping present in code; not executed.

**Fix (S):** Add a test that every saved-game id in room.ts maps to a catalogue label (extend games-catalog.test.ts).
**Test:** `none` (none)
**Also at:** `apps/web/src/screens/home.tsx:75 (cover uses the same mapping)`

### BIZ-006 — Name rule differs by layer: join screen and shared schema accept 20 characters, the engine and the server accept 16 (reopened)
*Medium · Confirmed · UC-02 Join by code/QR / BR-05 Name 2-16 characters (PLAN section 4) · all · `packages/engine/src/lobby.ts:29`*

**Impact:** A signed-in player with a long username is told the name is invalid after pressing join, and their saved name is cleared. Every new room hits this.
**Expected:** One name limit across the form, the schema and the engine.  
**Actual:** Form accepts 20, server refuses above 16.

**Fix (S):** OWNER QUESTION: 2-16 (PLAN) or 2-20? Then set NAME_MAX (lobby.ts:29) to the same value as MAX_NAME, or cap the pre-fill at the server limit (join.tsx). Update PLAN section 4 to match. Check that the same change does not break the engine test for 16.
**Test:** `packages/engine/src/lobby.test.ts` (passing)
**Also at:** `apps/web/src/screens/join.tsx:59 (client accepts up to MAX_NAME = 20)`, `apps/web/src/screens/join.tsx:91 (input maxLength = 20)`, `packages/shared/src/light.ts:32 (MAX_NAME = 20)`, `packages/shared/src/index.ts:19 (join schema max(MAX_NAME))`, `packages/engine/src/lobby.ts:39 (normaliseName rejects > NAME_MAX = 16) and room.ts:446-447 (returns invalid_name)`, `join.tsx:46 (on invalid_name the saved name is cleared)`, `Baseline status 'fixed' is wrong: the fix only moved the client limit`

### BIZ-007 — Al-Dakheel ships as the word variant, not the PLAN 5.2 location variant (owner decision)
*Medium · Confirmed · BR-17 Al-Dakheel vote and scoring · web · `packages/games/dakheel/src/index.ts:67`*

**Impact:** Business decision recorded. The location variant, spy guess and scoring remain unbuilt.
**Expected:** Behaviour as PLAN 5.2 (word variant).  
**Actual:** Behaviour matches PLAN 5.2 (word variant).

**Fix (S):** Accepted. Keep PLAN 5.2 as the source. Remaining owner check: docs/PROGRESS.md still to mention the variant.
**Test:** `packages/games/dakheel` (passing)
**Also at:** `PLAN.md:268-278 (section 5.2 now describes the word variant as built)`

### BIZ-008 — x2 stacks with a hidden double cell to x4 (owner decision)
*Medium · Confirmed · BR-09 x2 timing (owner decision) / BR-08 lifelines once per team · web · `packages/games/seen-jeem/src/index.ts:257`*

**Impact:** Recorded game rule. Players know that stacking gives x4.
**Expected:** x4 on a double cell.  
**Actual:** x4 (test).

**Fix (S):** Accepted. Owner to note the stacking rule in the in-game help text if one exists.
**Test:** `packages/games/seen-jeem/src/seen-jeem.test.ts` (passing)

### BIZ-018 — Answer Right: the code ends the answer at zero, but the timer hint says the game does not stop it
*Medium · Confirmed · BR-13 timers / UX (misleading copy) · web · `packages/games/seen-jeem/src/index.ts:228`*

**Impact:** A host reads that the game will not stop the answer, then finds the question ended with no score. The team that was answering loses the point without a visible cause.
**Expected:** Either the timer ends the question and the hint says so, or the timer is informational and the code does not end the question.  
**Actual:** The hint says informational; the code ends the question at zero.

**Fix (S):** OWNER QUESTION: (a) keep auto-end: change game-shared.ts:482 (EN and AR) to say the question ends at zero with no score; or (b) keep informational (owner decision): remove the deadline in games.ts:163 and the timeout branch in seen-jeem index.ts:228, and update seen-jeem.test.ts.
**Test:** `packages/games/seen-jeem/src/seen-jeem.test.ts` (passing)
**Also at:** `apps/server/src/games.ts:163 (seen-jeem adapter deadline: the answer end time)`, `packages/games/seen-jeem/src/index.ts:227 (timeout action checks the clock)`, `apps/server/src/room.ts:177-181 (alarm sends timeout at the deadline)`, `apps/web/src/lib/i18n/game-shared.ts:482 (EN: 'The timer is a guide only: the game does not stop the answer when it reaches zero.')`, `apps/web/src/setup/SeenJeemSetup.tsx:30 (hint shown under answer time)`

### OPS-006 — Username uniqueness is case-sensitive in the database; case-variant duplicate accounts are accepted
*Medium · Confirmed · Data integrity · backend · `apps/server/migrations/0002_accounts.sql:4`*

**Impact:** The business rule 'usernames are case-insensitive' is enforced only in application code. Two case-variant accounts can exist, after which login by that name returns an arbitrary match and can refuse the real owner.
**Expected:** The database rejects a second username that differs only by case.  
**Actual:** Both rows are stored.

**Fix (S):** New migration 0005: first find and merge any existing case-variant duplicates (query before changing anything), then CREATE UNIQUE INDEX users_username_nocase ON users(lower(username)). This also lets the login lookup use an index. Do not edit 0002.
**Test:** `apps/server/src/security/username-case.test.ts` (none)
**Also at:** `apps/server/src/accounts.ts:70 (app-level lower(username) check only)`, `apps/server/src/accounts.ts:91 (login lookup on lower(username), no index)`

### OPS-009 — No retention jobs: expired sessions, stale failed-login rows and dormant rooms are never purged
*Medium · Confirmed · Data retention · backend · `apps/server/src/room.ts:102`*

**Impact:** Names and account ids of dormant rooms and expired sessions stay on disk indefinitely, against the 12-hour rule in PLAN section 3. Failed-login keys, including usernames, grow without bound as new names are tried, which also adds D1 storage and write cost.
**Expected:** A scheduled job purges expired sessions and login_attempts older than 15 minutes, and a Durable Object alarm wipes rooms idle for 12 hours.  
**Actual:** No purge job exists.

**Fix (M):** Add a Worker scheduled() handler with a Cron Trigger (run daily): DELETE FROM sessions WHERE expires_at < unixepoch(); DELETE FROM login_attempts WHERE window_start < <now minus 15 min in ms>. For rooms, set a Durable Object alarm at lastActive + 12 h that calls deleteAll. Confirm the Free plan trigger allowance before enabling.
**Test:** `apps/server/src/security/pruning.test.ts` (none)
**Also at:** `apps/server/src/accounts.ts:178 (login_attempts rows deleted only after a successful login)`, `apps/server/src/accounts.ts (sessions rows never deleted on expiry)`, `packages/engine/src/expiry.ts:5 (12-hour rule)`, `apps/server/wrangler.toml (no triggers block)`

### OPS-015 — Display-name limits disagree: 20 characters at registration, 16 at join, so 17 to 20 character names fail to join
*Medium · Confirmed · API contract · all · `apps/server/src/accounts.ts:66`*

**Impact:** Signed-in players with long usernames must retype their name before every join. This adds friction to the core join journey.
**Expected:** One limit everywhere: display names truncated to 16 at registration, or all limits raised to 20.  
**Actual:** Limits disagree (20 at registration, 16 at join).

**Fix (S):** Define MAX_NAME = 16 once in packages/shared, use it in the accounts slice, the join schema and App.tsx, and add a contract test that a registered name is always joinable.
**Also at:** `packages/shared/src/index.ts:14 (join name max 16)`, `apps/web/src/App.tsx:337 (join name prefilled with the account display name)`, `apps/web/src/App.tsx:374 (client accepts 2 to 16 characters)`

### OPS-024 — Deploy applies the migration and deploys the Worker before the web build, and CI never runs the web build
*Medium · Confirmed · Release/rollback · infra · `.github/workflows/deploy.yml:48`*

**Impact:** A web build failure appears after the schema and the Worker are already live on production. The new Worker then runs with the old web app for as long as the build stays broken, and the rollback steps are not written for that case.
**Expected:** Every artefact is built and checked before anything reaches production, so a build failure stops the deploy before the migration.  
**Actual:** The migration and Worker reach production before the web bundle is built.

**Fix (S):** Add a `pnpm --filter @pingo/web build` step to the ci script (the README test list already has it), and make the deploy job build the web app first (upload it as an artefact). Then migrate and deploy the Worker and Pages.

### OPS-025 — No automated migration gate: nothing checks for destructive DDL, nothing rehearses on a fresh or copied database, and deploy skips staging
*Medium · Confirmed · Migration · infra · `.github/workflows/deploy.yml:48`*

**Impact:** A destructive migration, or one that fails halfway, reaches production with no automatic check. D1 has no automatic undo (runbook: 'Migrations have no automatic undo'), so the only recovery is Time Travel, which also rolls back everything written since.
**Expected:** A reviewed, rehearsed migration with a destructive-statement check before the production apply, and staging applied first.  
**Actual:** The production apply runs with no check, and staging is not used in the pipeline.

**Fix (M):** Add a CI job that applies all migrations to an empty local D1 (wrangler d1 migrations apply --local) and fails on DROP, RENAME or a rebuild unless the file header carries an explicit 'contract' marker approved by the owner. In deploy, apply the same migrations to pingo-db-staging first, then production.

### OPS-026 — Weekly production export is kept 90 days, but the workflow header and runbook say 7 days; the file holds password hashes
*Medium · Confirmed · Backup/restore · infra · `.github/workflows/export.yml:44`*

**Impact:** The owner expects a week of exports; the actual copy lasts 90 days in GitHub, so personal data and password hashes live about 13 times longer than documented. Anyone who can read the repository's artefacts can download the copies. Storage is GitHub, not owner-controlled storage.
**Expected:** Retention matches the documented policy; the export is encrypted or kept only in owner-controlled storage.  
**Actual:** Retention is 90 days, documented as 7; the export is an unencrypted SQL dump with password hashes.

**Fix (S):** Owner decision: set retention-days to the documented value (7 at most), or change the documentation and accept 90 days. Encrypt the dump before upload (for example age, with the public key in a repository secret) and record who can read the artefact.

### OPS-029 — Alerting is one GitHub failure e-mail for the uptime check; no error-rate, latency or backup alert, and no error tracking for the web app
*Medium · Confirmed · Observability · infra · `.github/workflows/uptime.yml:1`*

**Impact:** A rising error rate, a failing export or a slow database would be seen only when someone opens the dashboard or the health check fails. Front-end crashes on phones and TVs are invisible.
**Expected:** Each alert has an owner and a runbook entry, and covers error rate, latency, failed exports and client errors.  
**Actual:** One health check and workflow failure e-mails. No other alert exists in the repo.

**Fix (M):** Owner decision: configure Cloudflare notifications (Workers error or CPU alerts, where the plan allows them) and write one runbook line per alert naming the owner. Add a client error reporter only if the owner accepts the privacy cost; the consent gate in lib/analytics.ts would apply.

### PERF-002 — Question banks are imported eagerly: 105 KB gzip (29% of landing JS) that only seen-jeem players need
*Medium · Confirmed · Web bundle: data loaded on first paint · web · `packages/games/seen-jeem/src/questions.ts:2`*

**Impact:** Every phone and TV loads the entire question bank whether or not Answer Right is played. Costs about 105 KB gzip over 4G on the first visit and the parse time on a cheap phone.
**Expected:** Question banks loaded only when a seen-jeem game is set up or played  
**Actual:** Banks sit in the entry chunk and load on the landing page

**Fix (S):** Move the banks behind a dynamic import() inside the seen-jeem setup/play path (questions.ts can become async, or the game screen awaits a loader). The referee keeps its static import on the server.
**Also at:** `apps/web/src/seen-jeem.tsx:1 (value import of SJ_CATEGORIES pulls the whole seen-jeem index, questions included)`, `apps/web/src/board-quiz.tsx:2 (same value import)`, `packages/games/seen-jeem/src/index.ts:2 (imports QUESTIONS and the packs)`, `apps/server/src/room.ts:7 (server also loads the bank at module init: see PERF-008)`

### PERF-003 — Session replay records 100% of sessions: about 101 KB gzip of rrweb is fetched and run on every visit (owner decision)
*Medium · Confirmed · Third-party script cost (budgets.md: third-party scripts; TTI and CPU on cheap phones) · web · `apps/web/src/main.tsx:21`*

**Impact:** Each visit downloads about 101 KB gzip more than measured and runs DOM recording (rrweb) on a phone with a slow CPU, which can add jank on the game screens. Owners should decide whether 100% sampling is needed.
**Expected:** Replay sampling that matches the owner's analytics need, with the recorder loaded only for sampled sessions  
**Actual:** Replay on for every session (sampleRate 1)

**Fix (S):** Owner decision first: keep 100% replay or lower it (for example 10-25%). If it stays, measure the recording CPU cost on a mid-range Android before deciding. Do not remove replay without the owner's approval (it is an analytics feature).

### PERF-005 — Account history scans every saved game: LIKE on a JSON column reads all rows of all players per request
*Medium · Confirmed · Slow query (budgets.md: list with filters ≤500 ms p95; DB rows read per request) · backend · `apps/server/src/accounts.ts:32`*

**Impact:** Each history view reads every saved game ever finished, for all players, then keeps 10. Cost grows with the whole game history, not with the caller's. D1 bills rows read, so this also works against the free tier's daily row-read allowance (check current Cloudflare free limits before relying on the number).
**Expected:** History query reads only the caller's rows (index on user_id, ended_at), p95 ≤ 500 ms, rows read ≈ rows returned  
**Actual:** Full table scan on every call; rows read = total saved games

**Fix (M):** Add a join table saved_game_players(game_id, user_id, ended_at) with PRIMARY KEY (user_id, game_id) and an index on (user_id, ended_at). Write rows when a game is saved (room.ts maybeFinish) and backfill from players_json in a migration. Point history and deleteAccount at the table. Keep players_json for display.
**Also at:** `apps/server/src/accounts.ts:184 (deleteAccount runs the same LIKE scan)`, `apps/server/migrations/0002_accounts.sql (no index on saved_games)`

### PERF-020 — For returning visitors who accepted analytics, the Amplitude SDK (76 kB gzip) loads on idle, taking initial JS to about 202 kB gzip against the 170 kB budget
*Medium · Confirmed · Web bundle budget (budgets.md: JS shipped per route <= 170 kB gzip; finding at 350 kB) · web · `apps/web/src/lib/analytics.ts:45`*

**Impact:** About 19% over budget for a returning, consenting visitor on every landing visit, plus the SDK's own parse and init work on a cheap phone. Not a failure; it is a budget breach for one group of visitors.
**Expected:** Initial JS for the landing page <= 170 kB gzip for every visitor type  
**Actual:** Consenting returning visitors load about 202 kB gzip of JS on the landing page

**Fix (S):** Either start the SDK only on the first analytics event after the landing page, or load it after the game screen shows, or lower the SDK footprint (the @amplitude/analytics-browser autocapture options cover clicks, sessions, performance and network). Measure before and after with the build sizes.
**Test:** `apps/web/src/lib/analytics.test.ts` (passing)
**Also at:** `apps/web/src/main.tsx:19 (setupAnalytics starts the SDK when consent is yes)`

### QA-001 — Sign-in rejects a username with a stray space that sign-up accepted
*Medium · Confirmed · Functional: sign-in journey, input handling · web · `apps/server/src/accounts.ts:89`*

**Impact:** A player who types or autocompletes a trailing space cannot sign in to their own account and sees 'Wrong username or password', so they may think the account is lost. Workaround: retype the username.
**Expected:** Signed in (the server treats the username the same way sign-up does).  
**Actual:** 'Wrong username or password' (401 wrong_credentials).

**Fix (S):** Trim the username in the login route before the lookup, as register already does (accounts.ts:64). Use the same trimmed value for the rate-limit key.
**Test:** `apps/server/src/accounts.assurance.test.ts` (passing)
**Also at:** `apps/web/src/App.tsx:652 (sign-in input sends the value untrimmed)`

### QA-002 — Usernames are case-sensitive: a different capital letter fails sign-in and creates a near-duplicate account
*Medium · Confirmed · Functional: sign-in and sign-up, data integrity · web · `apps/server/src/accounts.ts:89`*

**Impact:** On phone keyboards that capitalise the first letter of a field, a player who registered 'ali' and types 'Ali' is refused. Two players can also hold 'Dina_01' and 'dina_01' as separate accounts, so the saved history and the 'already seen' records go to the wrong one. Whether the keyboard capitalises depends on the device; the server behaviour is confirmed.
**Expected:** Usernames match regardless of letter case (sign-in works, and sign-up says 'That username is taken' for a case-only difference). If the owner decides usernames are case-sensitive, the form must say so and the rate limit must match.  
**Actual:** Sign-in refused for the different case (401). Sign-up accepts a case-only duplicate (201).

**Fix (M):** Owner decision first (case-insensitive is what the rate limit already assumes). Then store username_lower with a UNIQUE index (or COLLATE NOCASE on the column) and look up by lower(username). Add autoCapitalize="none" autoCorrect="off" to both username inputs. Existing duplicates need a check before the index is added.
**Test:** `apps/server/src/security/username-case.test.ts` (passing)
**Also at:** `apps/server/migrations/0002_accounts.sql (username TEXT UNIQUE, case-sensitive)`, `apps/web/src/App.tsx:652 and :611 (username inputs do not set autoCapitalize="none")`, `apps/server/src/accounts.ts:85 (rate-limit key is lower-cased, so the code assumes case-insensitive usernames)`

### QA-003 — Five wrong passwords by anyone lock the real owner out of their account for 15 minutes
*Medium · Confirmed · Functional: account access, denial of service on a single account · web · `apps/server/src/accounts.ts:86`*

**Impact:** Anyone who knows a username can stop its owner signing in for 15 minutes, with no password and no access to the account. A player can be kept out of a game they are hosting. Limited data risk, but it is an easy nuisance attack on a named person.
**Expected:** The owner signs in from their own network. Failed attempts from one network slow that network down, not the account for everyone.  
**Actual:** 429 too_many_attempts for the correct password until the 15-minute window passes.

**Fix (M):** Count failures per (username, IP) pair for the lock, and keep a much higher cap per username as a backstop, so one network cannot lock out everyone. Consider a free Turnstile check after 3 failures. Security should review the threshold (security-engineer).
**Test:** `apps/server/src/security/login-limiter.test.ts` (passing)
**Also at:** `apps/server/src/accounts.ts:155 (isLocked checks the u: key for any IP)`

### QA-009 — Finished Dakheel and human-narrated Mafia games are never saved: no history, and Dakheel words repeat across games
*Medium · Confirmed · BR no-repeat rule and game history (landing promises both) · backend · `apps/server/src/room.ts:59`*

**Impact:** The landing page promises 'Questions and words you have seen do not come back' and 'keep a history of finished games'. For signed-in players, Dakheel words are never marked as seen, so they repeat in later games, and neither game appears in account history.
**Expected:** Dakheel and human-narrated Mafia are saved to saved_games when they end, and Dakheel item keys are stored in seen_questions for logged-in players.  
**Actual:** No saved_games row and no seen_questions row for these games.

**Fix (S):** Add cases to gameDone(): dakheel -> s.stage === 'revealed' || s.revealed; mafia -> s.ended.
**Test:** `.assurance/20261201-0145/tests/qa/room-flow.qa.test.ts` (passing)
**Also at:** `apps/server/src/room.ts:66 (secretHitler and mafiaApp use phase === 'ended'; mafia human uses state.ended, not handled)`, `apps/server/src/room.ts:168-187 (maybeFinish never fires for these games)`, `apps/server/src/room.ts:201 (dakheel usedItemKey is never stored)`

### QA-010 — The Room Durable Object (all live game intents and host permissions) has no automated test; the suite is green while QA-007 exists
*Medium · Confirmed · Test coverage gap: critical path (server referee) · backend · `apps/server/src/room.ts:1`*

**Impact:** Permissions, seat rejoin, reconnect, start/endGame and game-end recording are not checked by CI. Regressions in the referee logic reach production undetected.
**Expected:** Room intent tests (permissions, invalid state, duplicate intents, reconnect, game end) run in pnpm -r test.  
**Actual:** No such test in the repo.

**Fix (M):** Move the probe into apps/server/src/room.test.ts with a Durable Object stand-in, add reconnect, duplicate join, and action-before-start cases, and keep it in CI.
**Test:** `.assurance/20261201-0145/tests/qa/room-flow.qa.test.ts` (passing)

### QA-015 — Guests who type a room code (no sign-up) are told the room does not exist
*Medium · Confirmed · Functional: join-by-code for a signed-out guest (core journey blocked for a segment) · web · `apps/server/src/index.ts:48`*

**Impact:** A guest without an account who types the 4-letter code from the TV is refused, even though the room is open and the same guest can play from the QR link. Players who cannot scan (no camera, bad light, a TV far away) are blocked unless they sign up.
**Expected:** A signed-out guest who types a valid code of an open room reaches the name screen, as the QR link does.  
**Actual:** 'Room no longer exists' (the check returns 401 for a signed-out request).

**Fix (S):** Let GET /api/rooms/:code answer for signed-out guests: return { exists } without the login gate. Keep the per-account limit, and use a per-address limit for signed-out calls to keep codes from being guessed (SEC-007). Then add a test for a signed-out lookup.
**Test:** `apps/server/src/security/room-check-guest.test.ts` (passing)
**Also at:** `apps/web/src/screens/join.tsx:172-177 (any non-OK response is treated as 'room not found')`

### SEC-002 — Login lockout was keyed on the username only, so any network could lock out any account (now keyed per username and address)
*Medium · Confirmed · OWASP A07 Identification and Authentication Failures; API2:2023; CWE-307; ASVS V2.2.1 · backend · `apps/server/src/accounts.ts:126`*

**Impact:** A player's account can be blocked repeatedly by anyone who knows the username, which is public in lobbies and saved-game history.
**Expected:** A correct password from the owner's own network is not refused because of another network's failures  
**Actual:** 429 too_many_attempts for the owner

**Fix (S):** Done for the per-address claim. The username-wide backstop and the address-wide budget are one owner decision (see note).
**Test:** `apps/server/src/security/login-limiter.test.ts` (passing)
**Also at:** `.assurance/20261208-2338 business: tests/business/business-rules.test.ts BR-02 (fails: 'five failed sign-ins lock a username from any address')`, `apps/server/src/accounts.qa-run2.assurance.test.ts QA-016 (fails: 'no username-wide limit'; untracked file from the QA role)`, `SEC-016 (no address-wide limit)`

### SEC-014 — Password hashing uses PBKDF2-SHA256 at 50,000 iterations, below current guidance
*Medium · Confirmed · OWASP A02 Cryptographic Failures; ASVS V2.4.1; CWE-916 · backend · `apps/server/src/accounts.ts:4`*

**Impact:** If the D1 database leaks, offline guessing of weak passwords is cheaper than the guidance assumes; users often reuse passwords across services.
**Expected:** PBKDF2-HMAC-SHA256 at or above OWASP guidance, or Argon2 if available, with iteration count recorded per row for migration  
**Actual:** 50,000 iterations for all rows

**Fix (M):** Store an iteration count per row, raise the count for new hashes if the CPU budget allows (measure on the free plan), and rehash on successful login. Owner decision on CPU trade-off.
**Test:** `none` (none)
**Also at:** `apps/server/src/auth.ts:4 (PBKDF2_ITERATIONS = 50_000)`

### SEC-017 — A player removed by the host can keep playing the running game through a watch socket
*Medium · Confirmed · OWASP A01 Broken Access Control; API5:2023 BFLA; CWE-639; CWE-863 · backend · `apps/server/src/room.ts:463`*

**Impact:** The host's moderation control does not work in a running game: a kicked player keeps scoring, voting and answering, and the 10-minute block (BIZ-017) applies only to join. The effect is game integrity in a party game; no personal data is exposed.
**Expected:** The watch is refused with not_allowed, and the removed player cannot act in the game  
**Actual:** The watch is accepted and the guess is scored for the removed player

**Fix (M):** Keep a server-side set of removed seat ids for the room (cleared when the game ends) and refuse watch and actions from them. Also mark a kicked player out in the game state, or end the game when a player who is in it is kicked, so no game adapter treats them as a participant.
**Test:** `.assurance/20261208-2338/tests/security/sec-017-kicked-rejoin.test.ts` (failing)
**Also at:** `apps/server/src/room.ts:444-445 (kick block applies to join only, not to watch)`, `apps/server/src/room.ts:491 and :498-503 (kick removes the player from the lobby only; the game keeps the player)`, `packages/games/drawing/src/index.ts guess (checks s.players, which keeps the removed player)`

### SEC-018 — The host role of a guest-opened TV, or an empty host seat, can be taken by any socket that knows the room code
*Medium · Confirmed · OWASP A01 Broken Access Control; API5:2023 BFLA; CWE-639; CWE-284 · backend · `apps/server/src/room.ts:471`*

**Impact:** Any player who has the 4-letter code (shown on the TV to everyone in the room) can take the TV's host role when the TV refreshes, sleeps or loses Wi-Fi. The attacker can then kick players, end games and start games. The TV cannot take the role back while the attacker stays connected. Signed-in TVs are protected by SEC-001; guest TVs are not.
**Expected:** The empty host seat is not given to a phone. A guest TV can reclaim host only with the secret it was issued. A room with no host waits for its TV  
**Actual:** Any socket with the room code takes host after the TV drops; a null host is given to the next joiner

**Fix (M):** When a guest TV first claims host, store a hash of its token as the host secret (the TV holds the token, the lobby never shows it). Allow reclaim only with that token, and treat a connected socket with another token as the host. In joinLobby, do not set hostId when it is null. Needs an owner decision on whether a hostless room waits for its TV.
**Test:** `.assurance/20261208-2338/tests/security/sec-018-guest-host-takeover.test.ts` (passing)
**Also at:** `apps/server/src/room.ts:470 (owner = HOST_USER_KEY, which is null for a guest TV, so !owner passes)`, `packages/engine/src/lobby.ts joinLobby (hostId ?? playerId for new and rejoining players; a null host goes to the next joiner)`, `apps/server/src/room.ts:473-474 (host user key set to null for a guest)`

### A11Y-002 — Light theme: gold accent and some team colours used as text fail 4.5:1 (2.06 to 2.94:1)
*Medium · Likely · WCAG 2.2 1.4.3 Contrast (Minimum) (AA) · web · `apps/web/src/index.css:329`*

**Impact:** Low-vision players in light mode cannot read the room code tiles on the TV, the role or word, the phase hint, or the scores. The room code is needed to join.
**Expected:** Text in accent colour meets 4.5:1 on the light surfaces, or uses the dark text colour with the accent as a background.  
**Actual:** Accent gold text on white and cream is 2.06 to 2.25:1.

**Fix (M):** Add a light-theme text colour for accents (for example a darker gold, about #8A5A00, which passes on white), and keep the gold for fills only. Replace text uses of var(--color-accent) and team colours below 4.5:1 on light surfaces with a text token. Run the contrast script in CI.
**Test:** `apps/web/src/contrast.test.ts` (passing)
**Also at:** `index.css:96 .hint (mafia, fill-the-list, games)`, `index.css:101 .role (drawing.tsx:101, charades.tsx:84)`, `index.css:162 .sj-hint`, `index.css:169 .sh-title`, `index.css:457 .card-row.correct`, `index.css:464 .chain-word`, `index.css:546 .podium-score`, `index.css:115-199 other accent-as-text rules`, `index.css:158 .fl-slot.missed (team-4 text at 4.20 on bg)`

### A11Y-004 — Host seat menu opens as a dialog without moving focus; no Escape or focus return; list items turned into buttons
*Medium · Likely · WCAG 2.2 2.4.3 Focus Order (A); 4.1.2 Name, Role, Value (A) · web · `apps/web/src/App.tsx:455`*

**Impact:** A keyboard or screen-reader host presses Enter on a seat and nothing is announced; focus stays on the row. Reaching Kick or Make host requires tabbing through the list. Host controls (kick, move seat) are a core journey.
**Expected:** A dialog takes focus on open, closes with Escape, and returns focus to the trigger on close.  
**Actual:** Focus stays on the trigger; no Escape; list semantics removed by role=button on li.

**Fix (S):** Move focus to the sheet heading on open (tabIndex=-1), handle Escape, return focus to the row on close. Use a button element inside the li (or keep the li as listitem with a button child) so list semantics stay.
**Test:** `tests/browser/a11y-seat-sheet.spec.mjs` (none)
**Also at:** `App.tsx:440-443 li role=button tabIndex=0 inside ol.seat-list (list semantics removed)`

### A11Y-005 — Join-by-code input has no visible focus indicator (the field is hidden under the four boxes)
*Medium · Likely · WCAG 2.2 2.4.7 Focus Visible (AA) · web · `apps/web/src/index.css:363`*

**Impact:** A keyboard user (external keyboard, or a switch user) types the code without seeing which box is active. Typing still works, so the workaround is partial.
**Expected:** A visible focus indication on the current box.  
**Actual:** No focus indication from the hidden input.

**Fix (S):** Mark the box at index code.length as the current box (a class set while the hidden input has focus) and give it a visible outline. Keep the hidden input for typing.
**Test:** `tests/browser/a11y-seat-sheet.spec.mjs` (none)
**Also at:** `apps/web/src/App.tsx:503-510 (input.code-hidden with autoFocus; four aria-hidden spans)`

### A11Y-006 — Phone controls below the project's 48 px target rule (36 to 44 px), including the top-bar sign-out and language controls
*Medium · Likely · Project rule: player tap targets at least 48 px (CLAUDE.md). WCAG 2.2 2.5.8 Target Size (Minimum) (AA) passes at 24 px, so this is a project-rule failure, not a WCAG one · web · `apps/web/src/index.css:566`*

**Impact:** Players with motor impairment, and anyone tapping in a dim room on a moving phone, miss the small controls (sign-out, language, drawing pens). The project rule is 48 px.
**Expected:** 48 px minimum for player controls.  
**Actual:** 36 to 44 px.

**Fix (S):** Raise the top-bar controls and .linklike to min-height 48px (the top bar can wrap); raise .pen-dot and .draw-tools .tool to 48px.
**Test:** `apps/web/src/a11y-css.test.ts` (passing)
**Also at:** `index.css:563-564 .topbar-controls > * and .seg (44 px)`, `index.css:567 .icon-btn (44 px theme button)`, `index.css:568-569 .seg-btn (44 px language toggle)`, `index.css:248 and 268 .session-out (40 px, 14 px text)`, `index.css:258 .linklike (44 px): sign-up and login switch, sheet close`, `index.css:452-454 .pen-dot and .draw-tools .tool (44 px, drawer phone)`, `index.css:294 .land-faq summary (44 px, landing)`

### A11Y-007 — Letters board on the phone: 225 unnamed cell buttons of about 20 px, with no coordinates
*Medium · Likely · WCAG 2.2 2.5.8 Target Size (Minimum) (AA); WCAG 4.1.2 Name, Role, Value (A) · web · `apps/web/src/letters.tsx:24`*

**Impact:** The board is the main phone input of the Letters game. Motor-impaired players cannot reliably tap the right cell. Screen-reader users hear 225 unnamed buttons and cannot tell where a letter goes.
**Expected:** Targets at least 24 px with spacing, and each empty cell named with its coordinate.  
**Actual:** About 20 px targets; empty cells with no name.

**Fix (M):** On phones, let the player pick a square by row and column controls, or pinch-zoom the board to 48 px cells. Give each cell aria-label with its coordinate and letter or 'empty'. Keep a text status with the pending word (already present as lt-word).
**Test:** `apps/web/src/a11y-labels.test.ts` (passing)
**Also at:** `apps/web/src/index.css:211-212 (.lt-grid gap 2px, .lt-cell aspect-ratio 1, font clamp 10px to 18px)`, `index.css:220 (gap 1px, padding 2px)`

### A11Y-008 — Icon-only buttons without accessible names: judge buttons (check and cross emoji) and the wager plus and minus
*Medium · Likely · WCAG 2.2 4.1.2 Name, Role, Value (A) · web · `apps/web/src/seen-jeem.tsx:137`*

**Impact:** A screen-reader host cannot tell which team they are judging; a screen-reader player cannot tell what the wager buttons change.
**Expected:** Each button names its action and target, in both languages.  
**Actual:** Emoji or sign names with no context.

**Fix (S):** Add aria-label with the team name and action (new i18n keys judgeCorrectFor / judgeWrongFor / wagerUp / wagerDown in both ar and en). Keep the emoji with aria-hidden.
**Test:** `apps/web/src/a11y-labels.test.ts` (passing)
**Also at:** `seen-jeem.tsx:138 (cross button)`, `seen-jeem.tsx:221-222 (TV judge buttons)`, `seen-jeem.tsx:271-272 (wager minus and plus, no aria-label; value not linked to a label)`

### A11Y-009 — Game text inputs have only a placeholder as their label (the hint disappears on typing)
*Medium · Likely · WCAG 2.2 3.3.2 Labels or Instructions (A); 1.3.1 Info and Relationships (A) · web · `apps/web/src/charades.tsx:93`*

**Impact:** The instruction ('type a guess', 'a word starting with ...') disappears as soon as the user types, so a player who has forgotten it, or a screen-reader user who relies on the label, has no visible instruction. Affects every free-text answer in the game set.
**Expected:** A visible label (or visually hidden label) associated with each field, and a placeholder used only as an example.  
**Actual:** Placeholder-only fields.

**Fix (S):** Add aria-label (or a visible label above) to each free-text input, using the same i18n string. For games.tsx:385-387, link the label with htmlFor or wrap it. Set an explicit ::placeholder colour that meets 4.5:1 on the field background.
**Test:** `apps/web/src/a11y-labels.test.ts` (passing)
**Also at:** `drawing.tsx:134`, `one-hint.tsx:86 and :99 (style minHeight 48 only)`, `word-chain.tsx:83`, `five-right.tsx:64`, `who-am-i.tsx:113 and :144 (aria-label present on :125 and :144 only)`, `fill-the-list.tsx:131`, `games.tsx:385-387 (label class muted, no htmlFor, input placeholder only)`

### A11Y-010 — Drawing pad accepts pointer input only; the drawer role has no keyboard or screen-reader route
*Medium · Likely · WCAG 2.2 2.1.1 Keyboard (A) · web · `apps/web/src/drawing.tsx:109`*

**Impact:** A player who cannot use a pointer (keyboard, switch or screen-reader user) cannot play the drawer role of this game.
**Expected:** A keyboard-operable alternative, or a clear, accessible skip with a text-only drawer option.  
**Actual:** Pointer-only drawing.

**Fix (M):** Add a keyboard mode: a focusable canvas with arrow-key cursor, Space to start or end a stroke; or offer a 'describe the word' skip that the server accepts. Decide with the product owner.
**Test:** `apps/web/src/a11y-labels.test.ts` (passing)
**Also at:** `drawing.tsx:110-112 (onPointerDown, onPointerMove, onPointerUp, onPointerLeave only)`

### A11Y-011 — English UI shows the Arabic word to the drawer and the charade actor
*Medium · Likely · i18n (wrong-language content); WCAG 2.2 3.1.2 Language of Parts (AA) as a related check · web · `apps/web/src/drawing.tsx:101`*

**Impact:** An English-speaking drawer or actor is shown an Arabic word they may not read, so they cannot play. Affects every English session of these two games.
**Expected:** word.en when lang is en, word.ar when lang is ar.  
**Actual:** word.ar in both languages.

**Fix (S):** Select the word by lang (v.word[lang]) in both games; if the English word can be missing, fall back and show a note.
**Test:** `apps/web/src/a11y-labels.test.ts` (passing)
**Also at:** `drawing.tsx:108 (chip shows v.word.ar)`, `charades.tsx:84 (<strong className="role">{v.word.ar}</strong>)`

### A11Y-012 — Colour-only encoding: cipher key cards (red and green), and scale markers identified by colour and a tooltip
*Medium · Likely · WCAG 2.2 1.4.1 Use of Colour (A) · web · `apps/web/src/cipher.tsx:16`*

**Impact:** Colour-blind players (red and green is the most common confusion) cannot tell the teams' cards apart on the spymaster board or the scale. Screen-reader users get no key at all.
**Expected:** Colour plus a second cue (letter, icon or pattern) on key cards and markers.  
**Actual:** Colour only.

**Fix (M):** Add a short text suffix (for example a letter R, G, N, X) or an icon to each key card, and visible team names next to each scale marker. Add aria-label for each card with its key.
**Test:** `apps/web/src/a11y-labels.test.ts` (passing)
**Also at:** `cipher.tsx:25 (key red / green / neutral / assassin class)`, `cipher.tsx:28 (aria-pressed only)`, `index.css:479-489 (.cp-word.key.red, .green, .neutral, .assassin)`, `scale.tsx:19 (team mark: colour plus title attribute)`

### A11Y-013 — TV: labels, chips and captions set at 13 to 18 px (below the 20 px the app uses for TV copy)
*Medium · Likely · Project rule: TV text readable from 3 m (CLAUDE.md, large type, high contrast). Not a WCAG SC · web · `apps/web/src/index.css:343`*

**Impact:** Players sitting 3 m from the TV cannot read the phase name, the host badge, the QR caption or the connection state. These are the cues that tell the room what to do next.
**Expected:** TV text at 20 px or more, and the high-contrast tokens applied.  
**Actual:** 13 to 18 px in several TV classes.

**Fix (S):** Add a tv-scope override: .tv .chip, .tv .tag, .tv .og-sub, .tv .share-note, .tv .setting-note, .tv .status, .qr-card figcaption at 20-24px, with the same contrast.
**Test:** `apps/web/src/a11y-css.test.ts` (passing)
**Also at:** `index.css:343 .chip 13px (PhaseBar on TV game screens, drawing.tsx:51)`, `index.css:334 .tv-player .tag 13px (host badge, offline)`, `index.css:599 .og-sub 13px (TV game settings)`, `index.css:578 .qr-card figcaption 16px (scan caption on TV)`, `index.css:49 .status 15px (connection state on TV)`, `index.css:336 .tv-player .small-btn 14px (kick on TV)`, `index.css:382 .setting-note 14px`, `index.css:582 .share-note 14px`, `index.css:592 .og-label 17px, .stepper-label 17-18px (TV settings)`

### A11Y-014 — Arabic plural forms are not handled; counts use one form for every number
*Medium · Likely · i18n: Arabic plurals (zero, one, two, few, many, other) · web · `apps/web/src/lib/i18n.ts:409`*

**Impact:** Arabic players see ungrammatical counts for 1, 2, 3 to 10 and 11+ values. It is a visible defect in the default language on common screens.
**Expected:** Correct Arabic plural for each count (zero, one, two, few 3 to 10, many 11 to 99, other).  
**Actual:** One form for every count.

**Fix (M):** Add an Arabic plural helper (Intl.PluralRules('ar') returns zero, one, two, few, many, other) and make counted strings keyed by category (auCoins_one, auCoins_two, auCoins_few, auCoins_many, auCoins_other). Add a test per category.
**Test:** `apps/web/src/lib/plural.test.ts` (passing)
**Also at:** `i18n.ts:410 auPoints '{n} نقطة'`, `i18n.ts:485 wcLivesLeft 'ضايلك {n} أرواح' (1 life shows 'أرواح')`, `i18n.ts:621 playersOf '{n} من {max} لاعبين' (fixed form for every n)`, `i18n.ts:661 ltSentHint '+{n} نقطة'`, `apps/web/src/ui.tsx:101 fmt() substitutes the number only`

### A11Y-031 — Cipher word bank is Arabic-only (string[]), so English players see Arabic words; the grid is also forced dir=rtl
*Medium · Likely · i18n: wrong-language content (same class as A11Y-011); RTL/LTR layout rule (hard-coded direction) · web · `packages/games/cipher/src/words.ts:2`*

**Impact:** English-speaking players of Cipher are given Arabic clue words they may not read, so the game is not playable in English. Affects every English Cipher session.
**Expected:** Each Cipher word has an English form when the UI is English, or the game states it is Arabic-only before the room starts.  
**Actual:** Arabic-only word bank; grid direction fixed to rtl.

**Fix (M):** Owner decision first: either add English words as {ar, en} pairs (as drawing and charades do) and select by lang, or show Cipher as Arabic-only in the picker in English. Then bind cipher.tsx:24 dir to lang if English words are used.
**Test:** `packages/games/cipher/src/cipher.test.ts` (passing)
**Also at:** `apps/web/src/cipher.tsx:24 (cp-grid hard-coded dir=rtl, regardless of lang)`, `apps/web/src/letters.tsx:20 (Letters grid rtl: acceptable, Arabic letter game)`

### ARCH-005 — Finishing a game is not atomic: the once-only flag is set before the history and seen-question writes
*Medium · Likely · ISO 25010 Reliability (Fault tolerance) · backend · `apps/server/src/room.ts:171`*

**Impact:** A transient D1 error at the end of a game permanently drops that game from every player's history and skips the no-repeat marks, so questions can repeat. Nothing tells the players or the owner. Players with saved history see gaps.
**Expected:** History and seen marks are written once, or not at all, and retried on the next broadcast  
**Actual:** The flag says finished, and the history is never written.

**Fix (S):** Write saved_games and the seen_questions rows in one env.DB.batch() (D1 batches are atomic), then set the finished flag only after the batch succeeds. Or set the flag last.
**Test:** `none (propose apps/server/src/room-finish.test.ts with a D1 double that throws once)` (none)
**Also at:** `apps/server/src/room.ts:178-186 (saved_games insert and seen_questions batches)`

### ARCH-008 — Seen-question history grows without bound, and each game end writes players × questions rows
*Medium · Likely · ISO 25010 Scalability (capacity) · backend · `apps/server/src/room.ts:182`*

**Impact:** At about 330 row writes per finished game with 8 logged-in players, the daily free-tier D1 write allowance (100,000 rows per day at the time of writing; verify) caps the whole app at roughly 300 such games a day. Each game start also reads the full history of every seated player, so start latency grows with history. Both limits are tied to the free-only rule in CLAUDE.md.
**Expected:** Write and read cost per game is bounded and known; history is stored compactly per player  
**Actual:** Cost is linear in players × keys, and reads are unbounded

**Fix (M):** Store one row per game per player (or a bitmap or a per-category cursor) instead of one row per question. Limit reads to the bank size in use, or cache the seen set in the Room's storage per player. Measure rows written per game before deciding.
**Test:** `apps/server/src/security/seen-games.test.ts` (passing)
**Also at:** `apps/server/src/room.ts:207-213 (seenFor reads every seen row for every seated player at each game start)`

### ARCH-017 — The account id is used as the seat playerId and is broadcast to every room member
*Medium · Likely · ISO 25010 Security (Confidentiality); PLAN 9.1 Player identity · backend · `apps/server/src/room.ts:243`*

**Impact:** Other players in a room learn each logged-in player's account id, which is also the key the account routes use. PLAN 9.1 asked for an anonymous device playerId separate from accounts so accounts can attach later.
**Expected:** Seat ids are opaque per-room values; account ids never leave the server.  
**Actual:** Account users.id is the public playerId and the saved-games key.

**Fix (M):** Mint a random seat id per join and keep a server-side mapping seat -> user only where history is saved; broadcast only seat ids and names.
**Test:** `apps/server/src/security/seat-ids.test.ts` (passing)
**Also at:** `apps/server/src/room.ts:180 (userId stored from playerId)`, `apps/server/src/accounts.ts:32 (LIKE on userId)`

### ARCH-018 — No GameModule contract: the 17 game packages expose divergent setup/act signatures and the PLAN interface was not built
*Medium · Likely · ISO 25010 Maintainability (Modifiability) · all · `packages/games/letters/src/index.ts:1`*

**Impact:** Each new game needs bespoke adapter code in room.ts, and the board-game editor (PLAN 9.2) has no generic module to build on.
**Expected:** One typed GameModule interface that the room calls uniformly, with per-game adapters.  
**Actual:** Every game has its own signature and room.ts adapts each one by hand.

**Fix (L):** Add a GameModule type in packages/engine (types only) and one adapter file per game; migrate room.ts to a registry one game at a time; standardise the seen-set parameter name.
**Also at:** `apps/server/src/room.ts:290-448 (manual adaptation)`, `packages/games/mafia/src/index.ts (act without isHost)`, `PLAN.md section 3 'The game module contract'`

### ARCH-019 — Room DO writes game history and seen-questions, accounts.ts reads and deletes the same tables, and broadcast() writes to D1
*Medium · Likely · ISO 25010 Modularity; layering · backend · `apps/server/src/room.ts:218`*

**Impact:** A schema change to saved_games or seen_questions needs edits in two modules and the DO. A read path (broadcast) can write to D1, so a re-broadcast can cause writes.
**Expected:** One repository owns each table; the room calls an explicit finishGame step after a state change.  
**Actual:** Two modules and the DO share table knowledge; a write sits inside a broadcast.

**Fix (M):** Extract a saved-games and seen-questions repository in apps/server; call it from room.ts through an injected port; move maybeFinish out of broadcast() into the action and start handlers.
**Test:** `apps/server/src/arch-room.test.ts` (passing)
**Also at:** `apps/server/src/room.ts:168-187`, `apps/server/src/accounts.ts:31-48`, `apps/server/src/accounts.ts:185-197`

### ARCH-020 — Game timers are enforced only when a client reports them, not by the platform
*Medium · Likely · ISO 25010 Reliability (Fault tolerance) · web · `apps/web/src/cipher.tsx:70`*

**Impact:** If the TV is closed or disconnected at a deadline, the round stalls until another message arrives. PLAN section 3 said the platform owns timers (DO alarms).
**Expected:** The room advances on its own when a deadline passes.  
**Actual:** The room waits for the TV to report the timeout.

**Fix (M):** Schedule one DO alarm per game deadline (state.storage.setAlarm) and run the same timeout action server-side; keep client timers for display only.
**Test:** `apps/server/src/security/timers.test.ts` (passing)

### ARCH-021 — Error codes are untyped strings with three envelopes, and most codes fall back to a generic message
*Medium · Likely · ISO 25010 Usability (error messages); consistency · all · `apps/web/src/App.tsx:233`*

**Impact:** A locked-out user sees a generic error instead of a lockout message; a host sees a generic error when a game lacks enough questions.
**Expected:** One shared error-code enum in packages/shared used by server and web, one HTTP error shape, and an exhaustive mapping.  
**Actual:** Codes are free strings; the client maps a subset.

**Fix (S):** Define ErrorCode as a zod enum in packages/shared; use it in engine, games and server; make the web mapping an exhaustive switch.
**Test:** `apps/web/src/lib/errors.test.ts` (passing)
**Also at:** `apps/server/src/accounts.ts:90`, `apps/server/src/index.ts:33-36`, `packages/games/seen-jeem/src/index.ts:90`

### ARCH-022 — The server-to-client game view is typed as unknown and the web client holds it as any
*Medium · Likely · ISO 25010 Compatibility (contract) · web · `packages/shared/src/index.ts:31`*

**Impact:** A server view change that the client does not expect fails at runtime with no compile-time warning.
**Expected:** A discriminated union of game views in shared, keyed by the game id.  
**Actual:** No type check between server view and client component.

**Fix (M):** Export a GameView union from packages/shared built from the 17 view types; type the client state as GameView | null and narrow by game.
**Test:** `packages/shared/src/game-views.typecheck.ts` (passing)
**Also at:** `apps/web/src/games.tsx:545 (GameTableBody union)`, `apps/web/src/games.tsx:585 (GamePhoneBody union)`

### ARCH-023 — Web client imports runtime constants from game packages, so question content ships in the browser bundle
*Medium · Likely · ISO 25010 Performance efficiency (bundle size) · web · `apps/web/src/seen-jeem.tsx:1`*

**Impact:** Phones on slow networks download the whole question bank and game logic for a constant list. Conflicts with the mobile-first rule in CLAUDE.md.
**Expected:** The browser imports only category metadata, from a small module.  
**Actual:** Value import pulls the package index and its content.

**Fix (S):** Move category metadata into packages/shared or a content-free subpath export; measure with a Vite build and bundle analyser before and after.
**Test:** `packages/games/board-quiz/src/playable.test.ts` (passing)

### ARCH-024 — The Worker bundle carries a 3.67 MB Arabic dictionary and builds its Set at module load
*Medium · Likely · ISO 25010 Performance efficiency; deployability on Workers Free · backend · `packages/games/letters/src/dictionary.ts:14`*

**Impact:** Deploys can fail as the word list grows; every cold start pays parse cost; the same data is also in the client bundle if letters is imported there.
**Expected:** Dictionary lookups use a store sized for the data, loaded once or queried on demand.  
**Actual:** Entire word list is bundled and parsed into memory per isolate.

**Fix (M):** Move the word list to a D1 table with an index (or a compact binary asset) and query per check; add a size check in CI when CI exists.
**Test:** `apps/server/src/security/letters-words.test.ts` (passing)

### ARCH-025 — The room model has no owner, visibility or per-room capacity, so host transfer loses ownership
*Medium · Likely · ISO 25010 Modifiability (roadmap blocker) · backend · `packages/engine/src/lobby.ts:14`*

**Impact:** Public rooms, moderation and host transfer (PLAN 9.2 online mode) need an owner and visibility on the room; adding them later means migrating live room state.
**Expected:** Lobby carries ownerId, visibility and maxPlayers now, with hostId separate.  
**Actual:** Only hostId exists; ownership is implicit in the first joiner.

**Fix (S):** Add ownerId, visibility ('private') and maxPlayers to Lobby and set them at creation; keep hostId as the current operator.
**Test:** `packages/engine/src/lobby.test.ts` (passing)
**Also at:** `packages/engine/src/lobby.ts:81 (canHostCommand)`

### ARCH-026 — The game registry has no publicAllowed or licence field, so the public-launch gate cannot be enforced in code
*Medium · Likely · ISO 25010 Maintainability; compliance gate (PLAN 9.3) · all · `apps/server/src/room.ts:510`*

**Impact:** Before public launch a game could be offered publicly with no code-level check of its licence status.
**Expected:** Each game manifest carries licence and publicAllowed; the host catalog filters by them.  
**Actual:** Catalog has no licence or publicAllowed data.

**Fix (S):** Extend the manifest (with version) and have the server refuse public rooms for games not marked publicAllowed; this does not block private play.
**Test:** `apps/server/src/security/game-manifest.test.ts` (passing)
**Also at:** `PLAN.md section 9.1 (game registry row)`, `PLAN.md section 9.3`

### BIZ-009 — TV Kick button shown on a screen that is not host (re-verified fixed; no test)
*Medium · Likely · UC-05 Host controls (kick) / BR-06 host-only commands · web · `apps/web/src/screens/host.tsx:251`*

**Impact:** No dead Kick buttons on a watching TV.
**Expected:** No Kick on a non-host TV.  
**Actual:** Code shows Kick only for the host screen.

**Fix (S):** Add a component test for host.tsx:251.
**Test:** `none` (none)
**Also at:** `apps/server/src/room.ts:491 (kick requires host)`

### OPS-003 — WebSocket protocol has no version; Pages and Worker deploys can drift apart silently
*Medium · Likely · API contract / versioning · api · `packages/shared/src/index.ts:14`*

**Impact:** A cached Pages bundle on a phone can disagree with a Worker from another deploy with no signal to the user to reload. Adding a game is safe only if the Worker ships first; rolling back the Worker breaks new clients' start requests.
**Expected:** Protocol version in hello and on the WebSocket URL. Unsupported versions answer upgrade_required and the client prompts a reload. Changes stay additive.  
**Actual:** No version. Mismatches produce a generic error.

**Fix (M):** Add v: 1 to join and hello, accept a v parameter on /ws, return an upgrade_required error for unsupported versions, and show a reload prompt in the web client. Keep enum additions additive and deploy the Worker before Pages.
**Test:** `apps/server/src/security/protocol-version.test.ts` (none)
**Also at:** `packages/shared/src/index.ts (start.game z.enum rejects unknown game ids)`, `apps/web/src/App.tsx:360 (unknown error codes collapse to a generic message)`, `apps/server/src/room.ts webSocketMessage`

### OPS-010 — A transient D1 failure permanently drops a finished game's history and question marks
*Medium · Likely · Data integrity · backend · `apps/server/src/room.ts:171`*

**Impact:** One transient D1 error removes that game from the players' history and skips marking their questions as seen, so questions can repeat. No error is logged.
**Expected:** History and marks are written once, or retried until they are.  
**Actual:** The marker is set before the write, so a failed write is never retried.

**Fix (S):** Write the saved_games row and the seen marks in one env.DB.batch() (atomic in D1), and set the 'finished' marker only after it resolves. Alternatively use a deterministic id (room code plus game start time) with INSERT OR IGNORE so a retry is safe.
**Test:** `apps/server/src/arch-room.test.ts` (none)
**Also at:** `apps/server/src/room.ts:178 (saved_games INSERT after the flag is set)`, `apps/server/src/room.ts (seen_questions marks written in chunks of 90, not one batch)`

### OPS-022 — Deploy job trusts any workflow_run from a branch named main and any workflow_dispatch ref, with production secrets
*Medium · Likely · CI/CD workflow security · infra · `.github/workflows/deploy.yml:9`*

**Impact:** A pull request from a fork whose branch is named main can trigger a successful ci run, which starts this deploy with production secrets and checks out the fork's commit. A repo writer can also dispatch the deploy from any branch, skipping CI. Either path can push code to production and use the production Cloudflare token.
**Expected:** The deploy runs only for a push to main whose ci run passed, from main's own commit.  
**Actual:** The trigger filter and the job if: do not check where the run came from, and the job can take a commit from any ref.

**Fix (S):** Add to the deploy job if: github.event_name == 'workflow_dispatch' || (github.event.workflow_run.event == 'push' && github.event.workflow_run.head_repository.full_name == github.repository && github.event.workflow_run.head_branch == 'main'). Restrict workflow_dispatch to ref main (a check step fails when github.ref != 'refs/heads/main'). Set the production environment's deployment branch rule to main only.

### OPS-023 — Production Cloudflare secrets are in job-level env while pnpm install runs package install scripts
*Medium · Likely · CI/CD workflow security · infra · `.github/workflows/deploy.yml:28`*

**Impact:** A compromised dependency's install script runs with the production deploy token in its environment, and could change what is deployed. Export.yml is already protected this way; deploy.yml is not.
**Expected:** Deploy secrets are visible only to the steps that need them, and dependency install scripts run without them.  
**Actual:** All deploy secrets are visible to every step, including dependency install scripts.

**Fix (S):** Move the secrets to the steps that use them (wrangler deploy, Pages deploy, vite build). Use `pnpm install --frozen-lockfile --ignore-scripts` in the deploy job, then `pnpm rebuild` only if needed for wrangler, without the secrets in env.

### OPS-028 — A Worker rollback to a build with protocol 1 strands every open page on protocol 2 until the page is reloaded and the Pages build is rolled back too
*Medium · Likely · Release/rollback · api · `apps/server/src/room.ts:235`*

**Impact:** After a Worker rollback to a pre-v2 version, every page that loaded the v2 bundle cannot join or keep a room. Players see an outdated message and must reload after the Pages bundle is rolled back too. A TV or host screen in the middle of a game is lost.
**Expected:** A Worker rollback keeps every connected page working, or the runbook states that Pages must be rolled back first.  
**Actual:** A v2 page is refused by a v1 Worker and cannot reconnect.

**Fix (S):** Make the runbook's rollback order explicit (roll back Pages to the matching bundle first, then the Worker), and add the protocol number to the runbook's 'known-good versions' note. Longer term, keep the server accepting protocol 1 and 2 for one release, so a rollback is safe.
**Test:** `apps/server/src/security/protocol-version.test.ts` (none)

### PERF-004 — Drawing: each stroke resends the whole drawing to every socket, and the full game state is cloned and saved per action
*Medium · Likely · Realtime broadcast cost (no fixed budget; derived: a stroke should reach phones in under 200 ms on 4G) · backend · `apps/server/src/room.ts:223`*

**Impact:** In a long, busy turn, each phone downloads hundreds of KB after every stroke. At 1.6 Mbps a 813 KB message takes about 4 s to arrive, so the drawing lags on every screen. Likely reachable with a long turn of heavy drawing; typical turns are much smaller.
**Expected:** A stroke reaches all phones in under 200 ms on 4G; messages scale with the new stroke, not the whole drawing  
**Actual:** Every stroke sends the full drawing to every socket (up to 813 KB each)

**Fix (M):** (1) Send stroke deltas (a 'stroke' event with only the new points) and let the client append; send the full view on join or reconnect only. (2) Round coordinates to 4 decimals before storing (estimate: about 2.5x smaller JSON; verify). (3) Avoid the full JSON clone per action by mutating a copy only for changed fields. Keep the hidden-info rule: only the drawer's word is in the drawer's view.
**Test:** `packages/games/drawing/src/drawing.test.ts` (passing)
**Also at:** `packages/games/drawing/src/index.ts:94-100 (stroke appended and whole state cloned)`, `apps/server/src/room.ts:215-225 (broadcast builds one full view per socket)`

### PERF-008 — Seen-jeem question bank (1,676 questions) is also built at Room module load: about 22 ms init and 3 MB heap on every isolate
*Medium · Likely · Worker start-up CPU (10 ms CPU per request on Free) · backend · `packages/games/seen-jeem/src/questions.ts:31`*

**Impact:** Adds about 20 ms of start-up CPU to every new isolate (Node figure), on top of PERF-007. Combined start-up CPU of the two data modules is about 120 ms in Node.
**Expected:** Data modules loaded lazily per game, or pre-built at build time  
**Actual:** Bank and Map built at module load for every room isolate

**Fix (S):** Same approach as PERF-007: lazy-load the bank inside the seen-jeem setup and act paths; keep QUESTION_BY_ID built on first use.
**Also at:** `packages/games/seen-jeem/src/questions.ts:32 (QUESTION_BY_ID Map built at load)`, `apps/server/src/room.ts:7 (import * as sj)`

### PERF-009 — Username lookup uses lower(username) and cannot use the UNIQUE index: full scan of users on every register and login
*Medium · Likely · Slow query (budgets.md: simple read by ID ≤200 ms p95; no full scans on hot paths) · backend · `apps/server/src/accounts.ts:91`*

**Impact:** Every sign-in and every sign-up reads every user row, so D1 rows-read and latency grow with the number of accounts. Sign-in is an unauthenticated endpoint, so this cost is also reachable by anyone (rate-limit keys are checked first, so it does not stop the scan).
**Expected:** Index seek on the lower-cased username (rows read about 1)  
**Actual:** Full table scan (rows read = all users) on login and register

**Fix (S):** Store username_lower (or normalise on write) with a UNIQUE index, and query that column. Or declare username COLLATE NOCASE in a new migration. Keep the case-insensitive uniqueness rule that the code relies on.
**Test:** `apps/server/src/security/username-index.test.ts` (passing)
**Also at:** `apps/server/src/accounts.ts:70 (same pattern on POST /api/auth/register)`, `apps/server/migrations/0002_accounts.sql (username TEXT UNIQUE, no expression index)`

### PERF-010 — Login rate-limit table grows without bound: every failed sign-in for any username typed adds rows, and nothing prunes them
*Medium · Likely · Unbounded table growth on an unauthenticated endpoint (budgets: DB storage and rows written) · backend · `apps/server/src/accounts.ts:169`*

**Impact:** Any client can create a new row per distinct username it types, so the table grows with attacker-chosen keys, and D1 rows written and storage grow with it. The cost is storage and writes, not a page-speed problem, but it is reachable without an account.
**Expected:** Stale windows pruned (for example on each write, or by a periodic sweep) and table size bounded  
**Actual:** Rows persist indefinitely for every username ever tried

**Fix (S):** On each recordFailure, delete rows with window_start older than WINDOW_MS (cheap with an index on window_start), or move the counter into the Room/DO with a TTL. Add an index on window_start.
**Also at:** `apps/server/src/accounts.ts:160 (isLocked reads two keys per request)`, `apps/server/src/accounts.ts:178 (rows deleted only after a successful login for the same key)`, `apps/server/migrations/0003_login_attempts.sql (no TTL, no cleanup job, no index on window_start)`

### PERF-014 — TV screen re-renders the whole game tree on every message, and 15 game components re-render twice a second for their countdown
*Medium · Likely · Client render cost (budgets: INP ≤200 ms; TV readability is not affected but frame drops are) · web · `apps/web/src/ui.tsx:82`*

**Impact:** On a TV or an older phone, the whole game table re-renders at 2 Hz even when nothing changed, and twice per action. Not measured with the React profiler. Likely to cost frames on cheap hardware and a laggy feel on a large screen during timed rounds.
**Expected:** Only the countdown text re-renders on tick; a broadcast with unchanged view causes no re-render  
**Actual:** Re-render of the game subtree at 2 Hz plus two renders per message

**Fix (M):** (1) Move the countdown text into a small leaf component so the tick does not re-render the table. (2) Wrap GameTable/GameSetup in React.memo and pass stable props. (3) Combine lobby and game into one setState in HostScreen (or skip setState when the payload is unchanged).
**Also at:** `apps/web/src/App.tsx:264-265 (HostScreen sets lobby and game separately from each broadcast: two renders per action)`, `apps/web/src/App.tsx:244 (HostScreen; GameTable and GameSetup are not memoised)`, `apps/web/src/*.tsx: useCountdown used in 15 game components (charades, seen-jeem, scale, board-quiz, drawing, word-chain, who-am-i, five-right, cipher, fill-the-list, auction, game-ui, letters, one-hint, ui)`

### PERF-015 — Each room action writes the full game state and the timestamp to Durable Object storage, and several writes are redundant
*Medium · Likely · Durable Object storage writes per action (Workers Free daily row-write quota; quota figure not verified in this pass) · backend · `apps/server/src/room.ts:95`*

**Impact:** Writes scale with actions, not with players. On the Free plan the daily row-write quota is the real cap (exact figure not verified in this pass), so busy days across many rooms can hit it. Storage cost of one write is small; the count is what matters.
**Expected:** One write per action (game and lastActive together, without the delete when the key is not set)  
**Actual:** delete + put + get per action, and a full lobby put on every join or watch

**Fix (S):** Skip storage.delete('finished') unless the game just finished; store lastActive only on expireIfIdle checks; keep the 'finished' flag in the game state, not a separate key. Measure rows written per game with and without the change.
**Also at:** `apps/server/src/room.ts:94-100 (saveGame: delete finished, put game, put lastActive)`, `apps/server/src/room.ts:90-93 (save: put lobby and lastActive on every join, watch, kick)`, `apps/server/src/room.ts:168-170 (maybeFinish reads storage 'finished' on every broadcast)`

### PERF-019 — room_members grows by one row per room per signed-in player and is never pruned; sign-out and delete-my-data then fan out one Room call per row
*Medium · Likely · Unbounded table growth and fan-out (budgets: DB rows per request; subrequests per request) · backend · `apps/server/src/room.ts:452`*

**Impact:** The number of Room calls on logout grows with every room the account has ever joined, and a heavy user can exceed the 50-subrequest limit, which would make logout fail before the session delete (not verified). Storage also grows for every room code ever joined.
**Expected:** Membership rows bounded (for example pruned when the room expires) and sign-out does a bounded number of calls, not one per room ever joined  
**Actual:** Rows only added; logout and delete call every room ever joined, one at a time

**Fix (M):** Prune room_members when a room is wiped or idle for 12 h (the idle path already knows the code), or keep only the last N rooms per user. For sign-out, notify rooms in parallel with a cap, and delete the session before the fan-out so a failed fan-out cannot keep the user signed in.
**Also at:** `apps/server/migrations/0006_room_members.sql (table and room_members_by_room index)`, `apps/server/src/accounts.ts:150-158 (logout loop)`, `apps/server/src/accounts.ts:237-245 (delete loop)`, `apps/server/src/index.ts:96-104 (daily cron prunes sessions only)`

### QA-006 — Browser suite is red on main: secret-hitler fails on 2 of 2 runs, charades failed once
*Medium · Likely · Test reliability: flaky E2E on a core game journey · web · `tests/browser/secret-hitler.spec.mjs:6`*

**Impact:** The CI gate (pnpm ci runs test:browser) is red without a code change, so real regressions in Secret Hitler could be missed or ignored. Not a player-facing defect by itself.
**Expected:** Both specs pass on every run in the local setup.  
**Actual:** secret-hitler failed 2 of 2 runs (503 on register, then 120 s timeout); charades failed once and passed on re-run.

**Fix (M):** Investigate the local server under load (EPIPE, 503) and the test's wait points; replace fixed waits with web-first assertions; run the suite with one worker only after the server is ready. Do not raise the timeout until the wait point is known.
**Test:** `tests/browser/secret-hitler.spec.mjs` (none)
**Also at:** `tests/browser/charades.spec.mjs:5 (failed in 50 ms on the full run, passed on re-run)`, `tests/browser/helpers.mjs (register helper throws on non-201)`

### SEC-004 — Registration has no rate limit and reveals whether a username exists
*Medium · Likely · OWASP A04 Insecure Design; API4:2023; CWE-799; CWE-203 · backend · `apps/server/src/accounts.ts:62`*

**Impact:** Bulk account creation is cheap, which feeds SEC-001 and spam; each request costs Worker CPU on the free plan; usernames can be enumerated, which feeds SEC-002.
**Expected:** Per-IP limit on registration; username existence accepted as trade-off and documented  
**Actual:** No limit; explicit username_taken answer

**Fix (S):** Reuse the attempt counter for register (for example 10 per hour per IP) and return 429. Document the enumeration trade-off.
**Test:** `apps/server/src/security/login-limiter.test.ts` (passing)
**Also at:** `apps/server/src/accounts.ts:71 (username_taken response)`

### SEC-019 — Deploy workflow releases production secrets with no reviewer gate and runs install scripts with them in the environment
*Medium · Likely · OWASP A08 Software and Data Integrity Failures; CWE-829; CWE-1357 · infra · `.github/workflows/deploy.yml:9`*

**Impact:** The comment in deploy.yml says a reviewer approves each production deploy before secrets are released. That gate does not exist, so any push that passes CI on main deploys to production. A malicious dependency install script, or a compromised fork branch, could read the Cloudflare API token and change the production Worker or Pages site.
**Expected:** A required reviewer on the production environment; secrets exposed only to the deploy steps; install with scripts disabled; a check that the triggering run comes from this repository  
**Actual:** No reviewer rule; secrets in job env for all steps; install scripts run with the token available

**Fix (S):** (1) Owner: add required reviewers to the production environment. (2) Move the three secrets to the steps that use them. (3) pnpm install --frozen-lockfile --ignore-scripts, then rebuild only what is needed. (4) Add 'github.event.workflow_run.head_repository.full_name == github.repository' to the job if:.
**Test:** `none` (none)
**Also at:** `.github/workflows/deploy.yml:1-4 (comment says a reviewer must approve before any secret is released)`, `.github/workflows/deploy.yml:25 (condition on conclusion only; head_repository not checked)`, `.github/workflows/deploy.yml:30-32 (secrets at job level, visible to every step)`, `.github/workflows/deploy.yml:35-37 and :45 (checks out the CI head_sha, then pnpm install runs lifecycle scripts)`, `SCAN-001 (scanner, same workflow_run pattern)`

### ARCH-010 — Migration 0001 creates 9 tables that no code uses, and PLAN's D1-held content was never built; no ADR records the change
*Low · Confirmed · Data model (dead schema) and Documentation · backend · `apps/server/migrations/0001_init.sql:4`*

**Impact:** A later developer may write to an unused table or assume it holds the content. The live content model (code banks) is the opposite of the schema's. Without an ADR, the next person cannot tell whether the choice is deliberate.
**Expected:** Unused tables removed by a migration, or kept with a note, plus an ADR for the content decision  
**Actual:** Dead tables, and the decision is recorded only in PROGRESS.md

**Fix (S):** Write an ADR (docs/adr/0001-content-in-code.md) recording that banks live in code. Then remove the unused tables in migration 0006, or mark them reserved in a comment.
**Test:** `none` (none)
**Also at:** `PLAN.md section 4 (packs, questions, lists, locations, presets, custom_games, game_history, features)`

### ARCH-011 — Timestamps use mixed units, and the one column default is in seconds while the code writes milliseconds
*Low · Confirmed · Data model (types and units) · backend · `apps/server/migrations/0002_accounts.sql:26`*

**Impact:** Any insert that relies on the default writes a 1970 date that the web shows as 1970 (new Date(seconds) is read as ms). Future queries on time windows will be off by 1000×. No column name says the unit.
**Expected:** One unit everywhere, named in the column (e.g. ended_at_ms), default matches the code  
**Actual:** Mixed seconds and milliseconds with no names

**Fix (S):** Choose milliseconds and name the columns with _ms (new columns in a migration; keep old ones as is). Change the default to the same unit.
**Test:** `apps/server/src/saved-games-units.test.ts` (passing)
**Also at:** `apps/server/src/room.ts:180 (saved_games.ended_at written as Date.now(), milliseconds)`, `apps/server/src/accounts.ts:12 (sessions.expires_at in seconds)`, `apps/server/src/accounts.ts:161 (login_attempts.window_start in milliseconds)`, `apps/web/src/App.tsx:190 (new Date(endedAt), milliseconds)`

### ARCH-013 — Sessions and login attempts are never pruned, and sessions have no index on user_id
*Low · Confirmed · Data model (lifecycle) and performance · backend · `apps/server/src/accounts.ts:187`*

**Impact:** Expired sessions and abandoned login-attempt rows accumulate forever, which matters on a free-tier database. Account deletion scans sessions.
**Expected:** Expired rows pruned; index on sessions(user_id)  
**Actual:** Rows only grow

**Fix (S):** Prune expired sessions and stale login_attempts in the sign-in path (a cheap DELETE with a LIMIT), and add CREATE INDEX sessions_user ON sessions(user_id).
**Test:** `apps/server/src/security/pruning.test.ts` (passing)
**Also at:** `apps/server/migrations/0002_accounts.sql (sessions: token_hash PK, no index on user_id)`, `apps/server/src/accounts.ts:172 (login_attempts only deleted on successful sign-in for that key)`

### ARCH-014 — Dead configuration and protocol parts: ADMIN_PIN is declared and never read; the echo server message is never sent
*Low · Confirmed · ISO 25010 Maintainability (dead code) · backend · `apps/server/src/index.ts:8`*

**Impact:** Readers assume an admin PIN gate exists (PLAN's admin areas are not built), and the protocol type suggests a feature that does not exist. Both mislead the next change.
**Expected:** Only declared config and message types that are used, or a note that the item is reserved  
**Actual:** Two unused declarations

**Fix (S):** Remove ADMIN_PIN and the echo type, or mark them reserved with a comment that points to PLAN section 4 admin areas.
**Test:** `none` (none)
**Also at:** `packages/shared/src/index.ts:32 (ServerMessage 'echo' is never built or handled)`

### ARCH-027 — teamOf is copied into four game packages
*Low · Confirmed · ISO 25010 Maintainability (duplication) · all · `packages/games/seen-jeem/src/index.ts:181`*

**Impact:** A fix to team membership rules must be repeated in four places; cipher returns an index, the others a team object, so the copies already differ in meaning.
**Expected:** One engine helper, teamOf or teamIndexOf, with one return shape.  
**Actual:** Four private copies with two return shapes.

**Fix (S):** Move a teamOf helper into packages/engine next to Team and makeTeams; use it in all four games.
**Test:** `packages/engine/src/teams.test.ts` (passing)
**Also at:** `packages/engine/src/index.ts (Team, makeTeams exports)`

### ARCH-030 — Tracked file with a space in its name, and the letters word-list generator is not in the repo
*Low · Confirmed · ISO 25010 Maintainability (hygiene) · all · `tests/browser/tmp-mafia-shot.spec 2.mjs:1`*

**Impact:** The temp copy runs as an extra spec and confuses search; the word list cannot be regenerated or audited from the repo.
**Expected:** No temp files tracked; the generator and source for generated data are versioned.  
**Actual:** A temp spec is tracked; generated data has no tracked generator.

**Fix (S):** Delete the temp copy in a normal commit; add the generator script and its source list (or a documented source reference) under packages/games/letters.
**Test:** `packages/games/letters/scripts/build-dictionary.test.mjs` (passing)

### ARCH-031 — About 70 exports from game index files are referenced nowhere outside their package
*Low · Confirmed · ISO 25010 Maintainability (dead code) · all · `packages/games/scale/src/index.ts:1`*

**Impact:** Public surface is larger than needed, so refactors look riskier than they are.
**Expected:** Index files export only what other packages use; internal helpers stay private.  
**Actual:** Internal helpers are exported.

**Fix (S):** Remove value exports that only the package uses internally; keep types. Check tests before removing.
**Test:** `per-package vitest suites` (passing)

### ARCH-032 — Two games depend on content inside another game's package
*Low · Confirmed · ISO 25010 Modularity · all · `packages/games/board-quiz/src/index.ts:2`*

**Impact:** A content change in seen-jeem or charades alters another game's rules; the games cannot be versioned or shipped independently.
**Expected:** Question and word banks live in a content package that rule modules import.  
**Actual:** Games share content by importing each other's packages.

**Fix (M):** Create packages/content for question and word banks, imported by each game; keep the rule code in each game package.
**Test:** `packages/content/src/boundaries.test.ts` (passing)
**Also at:** `apps/web/src/board-quiz.tsx:2 (value import)`

### ARCH-035 — A pending migration copy duplicates an index that migration 0011 already created, and the migration numbering has a gap at 0005
*Low · Confirmed · Data model (migration hygiene) · backend · `apps/server/migrations-pending/0005_sessions_user_index 2.sql:4`*

**Impact:** If the pending file is moved into migrations/ and applied, every session write maintains two identical indexes, and the migration sequence looks broken to the next developer. Wrangler applies migrations by file name, so a name with a space is a risk during copy.
**Expected:** One index per column; numbering without unexplained gaps; no untracked copies in the repo.  
**Actual:** Duplicate index held outside the migration folder under a copy name; gap at 0005 with no note.

**Fix (S):** Delete the pending copy (owner decision) and note the 0005 gap in apps/server/migrations/README.md.
**Test:** `none` (none)
**Also at:** `apps/server/migrations/0011_session_prune_index.sql (CREATE INDEX sessions_by_user ON sessions(user_id))`, `apps/server/migrations/ (no 0005 file)`

### ARCH-036 — seen_questions is a legacy table with no writer, but account deletion still deletes from it
*Low · Confirmed · Data model (dead schema, lifecycle) · backend · `apps/server/src/accounts.ts:251`*

**Impact:** A table that nothing writes still costs a delete on every account deletion and misleads readers about where no-repeat history lives. The ARCH-007 compatibility claim cannot be true for rows in this table.
**Expected:** A legacy table is dropped in a migration once it is empty, or documented as reserved, and no code refers to it.  
**Actual:** Table and delete remain; ARCH-008's note says remote seen_questions has 0 rows.

**Fix (S):** Confirm 0 rows on remote D1, drop the delete from accounts.ts, then add a migration to drop seen_questions (owner decision on the drop).
**Test:** `none` (none)
**Also at:** `apps/server/migrations/0002_accounts.sql (seen_questions)`, `apps/server/migrations/0008_seen_games.sql (replacement)`, `apps/server/src/seen.ts`

### ARCH-037 — The web imports Mafia's role data and auto-setup as values from the game package root, so the full Mafia rules ship to phones and TVs
*Low · Confirmed · ISO 25010 Performance efficiency (bundle); Modularity · web · `apps/web/src/setup/MafiaSetup.tsx:4`*

**Impact:** Mafia rules and the engine are in the setup bundle for every TV and phone that opens the picker, against the mobile-first rule. A change to Mafia's root exports can break the web build unexpectedly.
**Expected:** The web imports role constants and the auto-setup helper from a content-free subpath, as seen-jeem does.  
**Actual:** Value import from the Mafia package root.

**Fix (S):** Export SPECIAL_ROLES and the role-count helper from a subpath (for example @pingo/game-mafia/roles) and import that in the web; measure the setup chunk.
**Test:** `none` (none)
**Also at:** `apps/web/src/setup/shared.tsx:3 (SPECIAL_ROLES value import)`, `apps/web/src/games.tsx:7 (value import from @pingo/game-mafia)`, `packages/games/mafia/src/auto.ts (607 lines)`

### ARCH-038 — packages/shared depends on all 16 game packages (type-only), so the wire contract changes whenever a game's view type changes
*Low · Confirmed · ISO 25010 Modularity (dependency direction) · all · `packages/shared/src/game-views.ts:4`*

**Impact:** Every new game edits packages/shared (package.json and game-views.ts) as well as its own package and the registry. Shared is the contract that should change least, but it now depends on the most volatile code.
**Expected:** Each game owns its view types, and shared composes them through one generated or listed union with a single place to add a game.  
**Actual:** Shared imports game internals directly.

**Fix (M):** Move each game's public view types into a small contracts subpath of its package (type-only, no runtime), keep one union in shared, and add the game to the union through the registry. Roadmap item with ARCH-001 and ARCH-002.
**Test:** `packages/shared/src/game-views.typecheck.ts` (passing)
**Also at:** `packages/shared/package.json (16 workspace dependencies on @pingo/game-*)`, `packages/shared/src/light.ts:60-61 (re-exports game-views)`

### ARCH-039 — Architecture-fitness tests do not guard the web-to-shared, server-to-web and shared-to-games rules, and the type-only cycle through shared's index, light and manifest is untested
*Low · Confirmed · ISO 25010 Maintainability (regression guard) · all · `apps/server/src/architecture-rules.test.ts:9`*

**Impact:** The rule that keeps zod out of phones and TVs can be broken by one import and nothing fails until a bundle is measured.
**Expected:** A test fails when a web file imports @pingo/shared without /light, when games import shared, or when light.ts imports a value from index.ts.  
**Actual:** Rules hold by convention; only the engine/games purity rule is tested.

**Fix (S):** Add apps/web/src/architecture-rules.test.ts scanning the web for @pingo/shared imports other than /light, and a check that light.ts has no value import from ./index. Add a games-do-not-import-shared check to architecture-rules.test.ts.
**Test:** `none (propose apps/web/src/architecture-rules.test.ts)` (none)
**Also at:** `apps/web/src/lib/game-view.ts (imports @pingo/shared/light, all 13 non-comment web imports)`, `packages/shared/src/manifest.ts:5 (type import of ./index, re-exported from light.ts:63)`

### ARCH-040 — Environment values are hard-coded to the production origin in code, so a staging or preview Worker without PUBLIC_ORIGIN uses production's rules
*Low · Confirmed · ISO 25010 Maintainability (configuration per environment) · backend · `apps/server/src/room.ts:536`*

**Impact:** A preview or staging Worker can read production's dictionary and accept production origins for live sockets. Errors in environment configuration are hidden. This makes staging tests less faithful.
**Expected:** Each environment sets its origin explicitly in wrangler config, and a missing value fails closed at start-up.  
**Actual:** Silent fallback to the production literal.

**Fix (S):** Remove the literal fallbacks; read PUBLIC_ORIGIN per environment in wrangler config; throw on a missing value at the first request.
**Test:** `none` (none)
**Also at:** `apps/server/src/index.ts:64 (origin check compares to the literal https://pingoapp.me)`, `apps/server/src/index.ts:23-24 (www redirect literal)`

### BIZ-010 — Room '12 hours without activity' copy overclaims: an open screen keeps the room alive (reopened)
*Low · Confirmed · BR-03 Room expiry 12 hours idle · api · `packages/engine/src/expiry.ts:6`*

**Impact:** The host is told something the code does not do.
**Expected:** Copy matches behaviour.  
**Actual:** Room stays while a screen is connected.

**Fix (S):** OWNER QUESTION: should an idle open screen expire after 12 hours? If yes, drop the openSockets condition in expiry.ts:6. If no, change the copy to say 'a room closes 12 hours after the last player or screen disconnects'.
**Test:** `apps/server/src/room-idle.test.ts` (passing)
**Also at:** `apps/web/src/lib/i18n/game-shared.ts:255 and :576 (copy: 'The room closes after 12 hours without activity')`, `apps/server/src/room.ts:147-148 (an open socket reschedules the idle check to now + 12 h)`, `apps/server/src/room.ts:158-160 (alarm: roomExpired needs zero open sockets)`

### BIZ-011 — Account history shows only 10 games per page (owner decision: paging)
*Low · Confirmed · BR-21 Saved games per player (scope) · api · `apps/server/src/accounts.ts:48`*

**Impact:** Recorded scope.
**Expected:** Next page reachable.  
**Actual:** Paging works (test).

**Fix (S):** Accepted. Owner may want the page size in PLAN section 9.1.
**Test:** `apps/server/src/security/account-history-paging.test.ts` (passing)

### BIZ-012 — Game names differed between the landing page and the picker (re-verified fixed)
*Low · Confirmed · UX heuristic (terminology consistency) · web · `apps/web/src/landing.tsx:17`*

**Impact:** One name per game.
**Expected:** Same name.  
**Actual:** Same name (code and test).

**Fix (S):** None.
**Test:** `apps/web/src/landing-names.test.ts` (passing)
**Also at:** `apps/web/src/lib/games-catalog.ts`

### BIZ-013 — Arabic name of the Mafia Queen role: 'البنت' (translation judgement)
*Low · Confirmed · UX heuristic (microcopy) / translation review · web · `apps/web/src/lib/i18n/game-mafia.ts:31`*

**Impact:** Recorded translation.
**Expected:** n/a  
**Actual:** n/a

**Fix (S):** Accepted.
**Test:** `none` (none)

### BIZ-014 — game_history table is unused; finished games live in saved_games (PLAN 9.1 wording)
*Low · Confirmed · Documentation drift (PLAN 9.1) · api · `apps/server/migrations/0009_drop_unused_tables.sql:1`*

**Impact:** Plan wording is out of date.
**Expected:** Plan matches data.  
**Actual:** Table dropped; plan not updated.

**Fix (S):** Owner to update PLAN 9.1 wording (not a code change).
**Test:** `none` (none)
**Also at:** `PLAN.md:202, :430`

### BIZ-015 — Answer Right timer: owner decided it is informational (not auto-ending)
*Low · Confirmed · BR-13 timers · web · `packages/games/seen-jeem/src/index.ts:228`*

**Impact:** Decision recorded.
**Expected:** Informational timer.  
**Actual:** Auto-end at zero (BIZ-018).

**Fix (S):** Accepted as a decision. The implementation conflict is BIZ-018.
**Test:** `packages/games/seen-jeem/src/seen-jeem.test.ts` (passing)
**Also at:** `BIZ-018 (new): the code ends the answer at zero, contradicting this decision`

### BIZ-016 — Questions shown in a game ended early count as seen (owner decision)
*Low · Confirmed · BR-04 No-repeat rule · api · `apps/server/src/room.ts:322`*

**Impact:** Recorded rule.
**Expected:** Shown questions excluded.  
**Actual:** Excluded (test).

**Fix (S):** Accepted.
**Test:** `apps/server/src/room-intents.test.ts` (passing)

### BIZ-017 — A kick is not a ban (owner decision); the code blocks the seat for 10 minutes (see BIZ-019)
*Low · Confirmed · UC-05 Host controls (kick) · api · `apps/server/src/room.ts:40`*

**Impact:** Decision recorded.
**Expected:** Kick is not a ban.  
**Actual:** 10-minute block (BIZ-019).

**Fix (S):** Accepted as the decision. Conflict tracked in BIZ-019.
**Test:** `apps/server/src/room-intents.test.ts` (passing)
**Also at:** `BIZ-019 (new)`

### BIZ-019 — Kicked player is blocked for 10 minutes and sees a generic error, which contradicts the owner decision (kick is not a ban)
*Low · Confirmed · UC-05 Host controls (kick) / kick rule (owner decision 8 Dec 2026) · api · `apps/server/src/room.ts:445`*

**Impact:** A host who removes a disruptive player gets a temporary block, but the removed player sees a generic error rather than the reason. The rule the owner decided is not what the room enforces.
**Expected:** Owner decides: rejoin at once (and the copy says a kick is not a ban), or a 10-minute block with copy that says so.  
**Actual:** 10-minute block with a generic error.

**Fix (S):** OWNER QUESTION: keep the 10-minute seat block (then add an error message and the copy 'the host removed you; you can rejoin in 10 minutes') or remove KICKED_KEY (room.ts:445-446, 497-499) so the rejoin is immediate. Either way, map kicked_recently in errors.ts with a test.
**Test:** `apps/server/src/room.test.ts` (passing)
**Also at:** `apps/server/src/room.ts:39-40 and :497-499 (KICKED_KEY, KICK_BLOCK_MS = 10 minutes)`, `apps/web/src/lib/errors.ts (kicked_recently has no entry, so errorGeneric is shown)`, `No 'a kick is not a ban' copy in apps/web/src/lib/i18n (grep: none)`

### BIZ-020 — Owner PIN unlock: lock timing differs from PLAN (10 minutes) and counts a correct PIN against the limit
*Low · Confirmed · BR-02 / PLAN section 4 Admin (PIN lock 10 minutes after 5 wrong attempts) · api · `apps/server/src/accounts.ts:84`*

**Impact:** The owner can be refused the unlock for up to 15 minutes after several tries, although PLAN says 10 minutes and only wrong PINs should count.
**Expected:** Wrong PINs lock out for 10 minutes; a correct PIN is not counted.  
**Actual:** Any attempt counts, 15-minute window.

**Fix (S):** OWNER QUESTION: keep 15 minutes and count all attempts (then correct PLAN section 4), or count only wrong PINs with a 10-minute lock (change accounts.ts:82-84 to a dedicated limit and count on failure only).
**Test:** `apps/server/src/security/username-backstop.test.ts` (passing)
**Also at:** `apps/server/src/accounts.ts:82-84 (adminKeys, then every attempt counted before the PIN check, default sign-in limit: 5 per 15 minutes)`

### BIZ-021 — Usernames allow English letters, digits and underscore only; PLAN allows Arabic names (open question)
*Low · Confirmed · Gap: username rule not in PLAN (PLAN section 4 covers player names) · api · `apps/server/src/auth.ts:16`*

**Impact:** An Arabic-speaking player cannot register with an Arabic username; the default display name is then Latin.
**Expected:** Owner decides: Latin only, or Arabic allowed.  
**Actual:** Latin only (code).

**Fix (S):** OWNER QUESTION: should usernames allow Arabic letters? If yes, change the rule in auth.ts:16 and the register copy, and keep NOCASE comparison for Latin only.
**Test:** `apps/server/src/auth.test.ts` (passing)
**Also at:** `apps/server/src/accounts.ts:105 (displayName defaults to the username)`

### OPS-005 — Migrations are forward-only with unguarded DDL; re-running a statement by hand fails
*Low · Confirmed · Migration · infra · `apps/server/migrations/0004_saved_standings.sql:2`*

**Impact:** Safe under normal wrangler use because d1_migrations tracks applied files. A partially applied or hand-run migration cannot be re-run, and no migration can be reversed, so recovery depends on backups (OPS-004).
**Expected:** New migrations state 'expand-only' in the header, use IF NOT EXISTS where SQLite allows, and carry a rollback note.  
**Actual:** Plain DDL with no rollback notes.

**Fix (S):** Leave applied migrations 0001 to 0004 unchanged. For new migrations, add an expand-only header, IF NOT EXISTS on CREATE, and a rollback note. Never edit applied files.
**Also at:** `apps/server/migrations/0001_init.sql:2 (CREATE TABLE without IF NOT EXISTS)`, `apps/server/migrations/0002_accounts.sql:2`

### OPS-007 — Hot lookups scan whole tables: sessions by user, saved games by member, users by lower(username)
*Low · Confirmed · Indexes · backend · `apps/server/src/accounts.ts:32`*

**Impact:** Each account-history view and each account deletion reads every saved game. The D1 free plan caps rows read at 5 million per day, so cost and latency grow with total history.
**Expected:** Indexed lookups. Account membership of games held in a join table with an index on user_id.  
**Actual:** Full scans on every call.

**Fix (M):** New migration: CREATE INDEX sessions_user ON sessions(user_id); CREATE INDEX sessions_expiry ON sessions(expires_at); add saved_game_players(user_id, game_id) with an index, backfilled from players_json, and switch the history and delete queries to it.
**Also at:** `apps/server/src/accounts.ts:184 (deleteAccount LIKE scan)`, `apps/server/src/accounts.ts:193 (DELETE FROM sessions WHERE user_id)`, `apps/server/migrations/0002_accounts.sql:16 (sessions has no user_id or expires_at index)`

### OPS-012 — Health endpoint checks D1 only, reports no release id, and turns a D1 failure into a bare 500
*Low · Confirmed · Observability · api · `apps/server/src/index.ts:26`*

**Impact:** A monitor cannot tell which release is live (see OPS-002 and OPS-003), and a partial failure looks like a generic server error.
**Expected:** 200 with {ok, release, checks:{d1, room}} when healthy, 503 with ok:false on failure, release id injected at deploy.  
**Actual:** Shallow check, no release id, uncaught failure.

**Fix (S):** Catch D1 errors and return 503 with ok:false; add a release value set at deploy time; add a cheap Room check.
**Test:** `apps/server/src/security/health-room-check.test.ts` (added)
**Also at:** `apps/server/src/index.ts:33-36 (no Room check)`, `.github/workflows/deploy.yml health check (does not compare release)`

### OPS-014 — Error responses use three different shapes; unknown API routes return plain text
*Low · Confirmed · API contract · api · `apps/server/src/index.ts:54`*

**Impact:** Clients must special-case each shape, and monitors cannot parse failures uniformly.
**Expected:** One JSON error envelope for every /api response (for example {error:{code,message}} or RFC 9457 problem+json), and JSON 404 for unknown /api paths.  
**Actual:** Three shapes plus defaults.

**Fix (S):** Create one jsonError helper used by index.ts and accounts.ts, return JSON 404 for unknown /api paths, and keep the existing code strings the web client depends on.
**Test:** `apps/server/src/error-shape.test.ts` (none)
**Also at:** `apps/server/src/index.ts:43 ('Bad room code' plain text)`, `apps/server/src/index.ts (GET /api/rooms/:code returns 200 {exists:false} for an invalid code)`, `apps/server/src/accounts.ts:118 (Google callback returns JSON to a browser navigation)`

### OPS-016 — Saved-games history returns a fixed 10 rows with no pagination; older games cannot be reached
*Low · Confirmed · API contract · api · `apps/server/src/accounts.ts:32`*

**Impact:** Players silently lose access to older history with no way to page through it.
**Expected:** Cursor pagination on (ended_at, id) with a maximum page size and a nextCursor field.  
**Actual:** Fixed 10 rows, no cursor.

**Fix (S):** Accept ?before=<endedAt>&limit=<n capped at 50> and return nextCursor.
**Test:** `apps/server/src/security/history-paging.test.ts` (none)

### OPS-019 — Nine tables and the features flag table are created but never read; the feature flags are not real switches
*Low · Confirmed · Data model hygiene · backend · `apps/server/migrations/0001_init.sql:5`*

**Impact:** Dead schema misleads the next developer, adds migration and backup cost, and the DB 'flags' look like kill switches but do nothing.
**Expected:** Only tables the app uses exist, and feature flags are either enforced or removed.  
**Actual:** Dead tables and unenforced flags.

**Fix (S):** Leave applied migrations as they are. Document the reserved tables or, after a backup and a row-count check on production, drop them in a new migration. Enforce or remove the feature flags.
**Also at:** `0001_init.sql: locations, presets, custom_games, admin_attempts, game_history, features`, `apps/web/src/landing.tsx (features matched as plain text only)`

### OPS-031 — CI has no lint, no secret scan and no dependency audit
*Low · Confirmed · CI/CD gates · infra · `package.json:13`*

**Impact:** A committed secret or a known-vulnerable dependency reaches the deploy job without a check. The only protection is code review by the single owner.
**Expected:** CI blocks committed secrets and high-severity advisories before the deploy job starts.  
**Actual:** No such step exists.

**Fix (S):** Add a secret-scan step (for example gitleaks, run as a pinned action with fetch-depth 0) and `pnpm audit --prod --audit-level high` to ci.yml, plus a lint script if the owner wants one. Owner to decide on the blocking level.

### OPS-032 — README and runbook contradict each other and the code: reserved tables, RPO/RTO, export, staging, pnpm version and cross-references
*Low · Confirmed · Documentation drift · infra · `README.md:1`*

**Impact:** During an incident someone reads the README and gets the wrong recovery time, or believes a table exists that was dropped. The owner cannot tell which document is current.
**Expected:** One source of truth for recovery targets, schema state and tooling versions, with consistent references.  
**Actual:** The documents disagree on each point above.

**Fix (S):** Make the runbook the source of truth. Replace the README backup section with a link to it, correct migrations/README.md, delete the 'still open' line about exports once storage is decided, and fix the ci.yml comment.

### OPS-033 — Duplicate copies with ' 2' in the name sit in the repo, including one in the migrations-pending folder
*Low · Confirmed · Repository hygiene · infra · `apps/server/migrations-pending/0005_sessions_user_index 2.sql:1`*

**Impact:** A copy renamed into apps/server/migrations would be applied by wrangler in the next deploy. A reader may take a stale copy of the runbook for the current one.
**Expected:** One current copy of each file, and no pending migration outside the migrations folder unless it is reviewed.  
**Actual:** Duplicate copies exist, and migration numbering has a gap at 0005.

**Fix (S):** Owner: delete the ' 2' copies after comparing them with the originals, and record in migrations/README.md that 0005 was never applied (the index it held is 0011).

### PERF-006 — zod (schema library, about 59 KB minified) ships to every phone and TV only for RoomCode and message schemas
*Low · Confirmed · Web bundle composition (budgets.md: JS per route; avoid heavy deps for light work) · web · `packages/shared/src/index.ts:1`*

**Impact:** About 59 KB minified (roughly 15 to 20 KB gzip, estimate, not measured separately) of parsing work on every page load, for a few small validators the phone never needs.
**Expected:** Client bundle has no schema library; schemas used only on the server  
**Actual:** zod is in the client entry chunk because the client imports @pingo/shared's values

**Fix (S):** Split @pingo/shared into a light entry (types, generateRoomCode, RoomCode regex without zod) and a server-only schema entry. The web imports only the light entry.
**Also at:** `packages/shared/src/index.ts:7 (RoomCode uses z)`, `apps/web/src/App.tsx:4 (value import of RoomCode and generateRoomCode from @pingo/shared)`

### PERF-013 — Room broadcast: the current protocol (v2, sent by the web client) still serialises the lobby and the game view per socket; the lobby-once fix covers only protocol v1 clients
*Low · Confirmed · Realtime fan-out cost (no fixed budget; derived: an action should reach phones in under 200 ms on 4G) · backend · `apps/server/src/room.ts:223`*

**Impact:** Traffic and CPU scale with sockets times full state on every tap, including the many small actions in a voting or buzzing round. On a shared 4G connection this adds latency and battery use on phones. Not a failure today; measurable at 12+ sockets.
**Expected:** Each socket gets one lobby update only when the lobby changes, and a view only when its view changed (or a delta)  
**Actual:** Every action sends lobby + game to every socket; the same lobby JSON is serialised N times

**Fix (S):** Serialise the v2 room message once per distinct (hostId, viewer kind) and send the same string where the view is identical, or send the lobby only when its version changes. Add a test with proto 2 sockets that counts JSON.stringify calls with type 'room'.
**Test:** `apps/server/src/room-broadcast.test.ts` (passing)
**Also at:** `apps/server/src/room.ts:215-225 (broadcast: loop over sockets, lobby sent N times, viewFor per socket)`, `apps/server/src/room.ts:144 (viewFor recomputes the host view inside each player view)`

### PERF-017 — Unused flag and country assets (about 6 MB) sit in the web source tree and are deployed with public assets
*Low · Confirmed · Repository and deploy hygiene (budgets: total page weight not affected; upload size) · web · `apps/web/src/assets/countries.json:1`*

**Impact:** No page-weight impact (not imported, and public files load only when requested). Adds repository size and Pages upload time. Maintenance risk: duplicate flag sets in two places.
**Expected:** Single source for flags; unused files removed or moved out of src  
**Actual:** Two copies of the flag set (src/assets and public), plus an unused 1.8 MB JSON

**Fix (S):** Delete src/assets/flags and countries.json if unused (owner to confirm), and keep one flag set in public. Not a runtime change.
**Also at:** `apps/web/src/assets/flags (256 files, 4.1 MB, no imports)`, `apps/web/public/flags (255 files, 4.1 MB, referenced on demand by seen-jeem pack-images URLs)`, `apps/web/public/maps (236 files, 2.1 MB, referenced on demand by pack-images)`

### QA-012 — Landing page keeps a second inline ar/en dictionary outside lib/i18n.ts
*Low · Confirmed · i18n: single dictionary and parity test (CLAUDE.md) · web · `apps/web/src/landing.tsx:28`*

**Impact:** Landing text can drift between Arabic and English with no test catching it; translators have two places to update.
**Expected:** All UI text, landing included, lives in the single i18n dictionary covered by the parity test.  
**Actual:** Landing copy lives in landing.tsx and is outside the parity test.

**Fix (S):** Move the landing copy into lib/i18n.ts under a landing namespace and extend i18n.test.ts to check ar/en key parity for it.
**Test:** `apps/web/src/lib/i18n.test.ts` (passing)
**Also at:** `apps/web/src/landing.tsx:15-25 (game catalogue names and descriptions inline)`, `apps/web/src/landing.tsx:132 and 187 (aria-label and placeholder text as inline ternaries)`

### QA-014 — Lobby broadcast gives every socket the account id of each signed-in player
*Low · Confirmed · Information exposure to peers (identifiers) · backend · `apps/server/src/room.ts:219`*

**Impact:** Any player in a room can learn the stable account id of every other player, which can be used to link accounts across rooms. Not personal data itself, but it should not leave the server.
**Expected:** Peers see a per-room opaque seat id, not the account id.  
**Actual:** Account id sent to every socket.

**Fix (S):** Map playerId to a per-room random seat token in the lobby view; keep the account id server-side.
**Test:** `apps/server/src/security/seat-ids.test.ts` (passing)
**Also at:** `apps/server/src/room.ts:135 (userId from the session is used as the seat playerId)`, `apps/server/src/room.ts:243 (playerId = att.userId)`

### QA-017 — Display names cut at 20 characters can end in half an emoji (broken glyph shown to other players)
*Low · Confirmed · Functional: input length handling (unicode) · api · `apps/server/src/accounts.ts:105`*

**Impact:** A player who types an emoji near the 20-character limit gets a name that shows as a broken character in the lobby and on the TV. Cosmetic, but it is user-visible and affects every screen that shows the name.
**Expected:** The name is cut on a character boundary (the emoji is dropped or the name is cut before it).  
**Actual:** The name is cut between the two halves of the surrogate pair.

**Fix (S):** Cut by code points, not UTF-16 units: `Array.from(name).slice(0, MAX_NAME).join("")`, in both register and the Google callback. Use the same helper wherever MAX_NAME is applied to names.
**Test:** `apps/server/src/security/display-name-length.test.ts` (passing)
**Also at:** `apps/server/src/accounts.ts:195 (Google sign-in name: (info.name ?? "Player").slice(0, MAX_NAME))`

### SEC-010 — No security headers configured in the repo for the Pages site (CSP, frame protection, nosniff)
*Low · Confirmed · OWASP A05 Security Misconfiguration; ASVS V14.4 · web · `apps/web/public:1`*

**Impact:** Without frame-ancestors the game UI can be framed (clickjacking); without CSP, future XSS is harder to contain.
**Expected:** CSP with frame-ancestors 'none' (or X-Frame-Options DENY), nosniff, Referrer-Policy, HSTS  
**Actual:** Not in repo; live state unknown

**Fix (S):** Add apps/web/public/_headers with these headers and verify on staging.
**Test:** `apps/web/src/lib/security-headers.test.ts` (passing)

### SEC-015 — A successful sign-in cleared the per-address failure counter (that counter no longer exists; the spray gap it left is SEC-016)
*Low · Confirmed · OWASP A07 Identification and Authentication Failures; CWE-307; ASVS V2.2.1 · backend · `apps/server/src/accounts.ts:126`*

**Impact:** With one account of their own, an attacker can keep spraying many usernames from one IP past the per-IP limit; the per-username limit still applies per name.
**Expected:** Per-IP counter not cleared by a success from that IP (or cleared only per username)  
**Actual:** Counter reset; limit restarts

**Fix (S):** Done by removing the IP-only key. Do not reintroduce a success-reset on an address-wide key; SEC-016 needs an address budget that a success does not clear.
**Test:** `.assurance/20261208-2338/tests/security/sec-016-login-spray.test.ts` (passing)

### A11Y-003 — Turns, results and connection changes are not announced (no live region for game state)
*Low · Likely · WCAG 2.2 4.1.3 Status Messages (AA) · web · `apps/web/src/App.tsx:386`*

**Impact:** A screen-reader player on a phone is not told when it becomes their turn, when a round ends, or that the connection dropped and the seat is being restored. They must re-read the screen to find out.
**Expected:** Status changes that matter to the player (your turn, round result, connection lost or restored, kicked) are announced with role=status or aria-live=polite, and only once per change.  
**Actual:** Silent DOM changes; only errors are announced.

**Fix (M):** Add one polite live region per screen (for example in TopBar and in each game phone view) that receives the turn and result text. Announce connection changes from the connection status. Do not put the per-second timer in a live region.
**Test:** `apps/web/src/lib/announce.ts` (none)
**Also at:** `App.tsx:380-381 kicked screen (plain paragraph, no role)`, `App.tsx:264-266, 354-362 lobby and error state updates`, `fill-the-list.tsx:130 'your turn' hint (.hint)`, `games.tsx turn and result messages (flYourTurn, cpYourTurn, wcYourTurn, ltChipYourTurn)`, `App.tsx:65 connection status text in top bar (no live region)`

### A11Y-015 — Control boundaries in light and dark themes are below 3:1 (1.44:1 light, 1.62:1 dark) on selectable cards and rows
*Low · Likely · WCAG 2.2 1.4.11 Non-text Contrast (AA) · web · `apps/web/src/index.css:409`*

**Impact:** Low-vision players may not see that rows are tappable. Limited because the labels are visible text.
**Expected:** Control boundaries at least 3:1, or a non-border affordance.  
**Actual:** 1.44:1 (light), 1.62:1 (dark).

**Fix (S):** Introduce --color-control-border with at least 3:1 on surface for selectable controls (for example #8A7F6E in light, #8F8577 in dark). Keep the decorative card border as is.
**Test:** `apps/web/src/contrast.test.ts` (passing)
**Also at:** `index.css:47 .card border (token --color-border)`, `index.css:346 .seat-row`, `index.css:392 .role-card`, `index.css:442 .card-row`, `design-tokens.json color.light.border #E2D6C2 on #FFFFFF = 1.44:1; color.dark.border #4A4A4A on #2A2A2A = 1.62:1`

### A11Y-016 — Sign-up username error is an alert that is re-announced on every keystroke while the name is invalid
*Low · Likely · WCAG 2.2 4.1.3 Status Messages (AA); 3.3.1 Error Identification (A) · web · `apps/web/src/App.tsx:612`*

**Impact:** Screen-reader users hear the rule again on every typed character, which makes typing a valid name slow and noisy.
**Expected:** One announcement per error state change; the rule stays readable via aria-describedby.  
**Actual:** Re-announcement on every keystroke.

**Fix (S):** Keep aria-invalid and aria-describedby (already present). Remove role=alert from the field message (or announce only when the error first appears, or on blur).
**Also at:** `App.tsx:591 invalidUser is true from the first character`

### A11Y-017 — Language switch: names are 'EN' and 'ع' (one Arabic letter) and are hard-coded, not from i18n
*Low · Likely · WCAG 2.2 4.1.2 Name, Role, Value (A); 3.1.2 Language of Parts (AA) · web · `apps/web/src/App.tsx:78`*

**Impact:** A screen-reader user cannot tell which button switches to which language. In English mode, the Arabic letter is read as a letter, not as 'Arabic'.
**Expected:** Accessible names 'English' and 'العربية' with lang attributes, from i18n.  
**Actual:** Literal 'EN' and 'ع'.

**Fix (S):** Use the langSwitch keys as visible text and aria-label per button, with lang="en" on the English button and lang="ar" on the Arabic button. Or use a single button named with the target language.
**Also at:** `App.tsx:80 (ع button)`, `apps/web/src/lib/i18n.ts:26 langSwitch 'EN' and :806 langSwitch 'ع' (keys exist but are not used)`

### A11Y-018 — Sign-in and sign-up forms: password hint and error not tied to the field; login fields lack dir; username Enter does nothing
*Low · Likely · WCAG 2.2 3.3.1 Error Identification (A); 3.3.2 Labels or Instructions (A); 1.3.1 Info and Relationships (A) · web · `apps/web/src/App.tsx:615`*

**Impact:** Screen-reader users do not hear the password rule when they focus the password field. A wrong password is announced, but not tied to the field. Typing a username and pressing Enter does nothing, which is unexpected for a form.
**Expected:** Hints and errors programmatically associated with the field; a native form so Enter submits.  
**Actual:** Unassociated hint and error; no form element.

**Fix (S):** Give the hint an id and aria-describedby on the password input; set aria-invalid and aria-describedby on the field when the server rejects it; wrap each form in <form onSubmit>; add dir="ltr" to the login inputs.
**Also at:** `App.tsx:618 field-hint not linked with aria-describedby on #su-pass`, `App.tsx:620 and :655 generic error below the form, no aria-invalid on the field`, `App.tsx:651-654 LoginScreen inputs have no dir=ltr (SignupForm has dir on #su-user and #su-pass)`, `App.tsx:644-656 no <form>; Enter submits only from the password field`

### A11Y-019 — Repeated generic names: TV kick buttons are all 'Kick' with no player; picker cards use aria-pressed on a navigation button
*Low · Likely · WCAG 2.2 2.4.6 Headings and Labels (AA); 4.1.2 Name, Role, Value (A) · web · `apps/web/src/App.tsx:320`*

**Impact:** A screen-reader host cannot tell which player a kick button removes. A picker-card announced as a toggle confuses users about whether choosing it has an effect.
**Expected:** Each kick names its player; picker cards are plain buttons.  
**Actual:** Identical names; aria-pressed on a non-toggle.

**Fix (S):** Use fmt(t.kickName, { name }) as the aria-label (the key kickName already exists). Remove aria-pressed from picker-card.
**Also at:** `apps/web/src/games.tsx:174 picker-card has aria-pressed={false} and navigates (setGame) rather than toggling`, `App.tsx:103 PlayerList kick is defined but not rendered (dead code)`

### A11Y-020 — Settings groups have no group semantics; the Reveal control is a div inside a button without aria-expanded
*Low · Likely · WCAG 2.2 1.3.1 Info and Relationships (A); 4.1.2 Name, Role, Value (A) · web · `apps/web/src/ui.tsx:95`*

**Impact:** A screen-reader user hears 'Yes, toggle button, not pressed, 2 of 4' without the question. The Reveal state (role hidden or shown) is not announced, and the content of the button changes.
**Expected:** role=group with aria-labelledby for choice groups; aria-expanded on Reveal; live announcement for Stepper value changes.  
**Actual:** Missing grouping and states.

**Fix (S):** Wrap each choice in role=group aria-labelledby the label id; give Reveal aria-expanded and use span (not div) inside; use role=status for Stepper value or announce on change.
**Test:** `apps/web/src/a11y-labels.test.ts` (passing)
**Also at:** `ui.tsx:47-60 Choice (span label, aria-pressed chips, no role=group)`, `ui.tsx:107-136 OptionGroup (span label not associated with the cards)`, `ui.tsx:29-35 Stepper value span not announced on change`, `ui.tsx:95-97 Reveal (block div inside button, no aria-expanded)`

### A11Y-021 — English words and room codes inside Arabic pages have no language markup; the TV room code tiles use aria-label on a plain div
*Low · Likely · WCAG 2.2 3.1.2 Language of Parts (AA); 4.1.2 Name, Role, Value (A) · web · `apps/web/src/App.tsx:299`*

**Impact:** A room code is read in Arabic pronunciation or letter by letter, which slows joining. The Google label is read in Arabic pronunciation.
**Expected:** lang="en" on the code and on the Google label; the code group has role=group or is one text node.  
**Actual:** No language on code or Google; aria-label on div.

**Fix (S):** Put the code in one <span lang="en" dir="ltr">{code}</span> with aria-label on a role=group, or use visually hidden text. Wrap 'Google' in <span lang="en">.
**Also at:** `App.tsx:283 and :401 (codes in dir=ltr, no lang)`, `App.tsx:658 Google sign-in link (text in Arabic with 'Google', no lang span)`, `App.tsx:299 aria-label on div.tv-code-tiles with no role (naming a generic element is prohibited in ARIA 1.2)`

### A11Y-022 — Page title is the same on every app screen (static Arabic title; only the landing page changes it)
*Low · Likely · WCAG 2.2 2.4.2 Page Titled (A) · web · `apps/web/src/landing.tsx:122`*

**Impact:** Screen-reader users switching between Home, Host and Join hear the same title; they cannot tell which screen they are on from the window title.
**Expected:** A unique, descriptive title per route in the current language.  
**Actual:** Static title.

**Fix (S):** Set document.title from the router (a short string per screen, in i18n, for example 'Host room CODE · Pingo'), and update it when lang changes.
**Also at:** `apps/web/index.html:11 static title 'Pingo · بينجو'`

### A11Y-023 — No skip link; the top bar (up to 6 controls) is repeated on every screen before the content
*Low · Likely · WCAG 2.2 2.4.1 Bypass Blocks (A) · web · `apps/web/src/App.tsx:56`*

**Impact:** Keyboard and switch users tab through the session controls on every screen. Limited because the top bar is short on phones.
**Expected:** A skip link to main, visible on focus.  
**Actual:** No skip link.

**Fix (S):** Add a visually hidden 'Skip to main content' link (i18n key) as the first element, targeting #main with tabIndex=-1.
**Also at:** `apps/web/src/App.tsx:59 header landmark (present, good)`, `apps/web/src/App.tsx:166, 277, 293, 400 main landmark (present, good)`

### A11Y-024 — Landing page strings sit in an inline dictionary outside lib/i18n.ts, so the parity test does not cover them; the count of games is out of date
*Low · Likely · i18n: missing translation guard; content accuracy · web · `apps/web/src/landing.tsx:28`*

**Impact:** Future string changes on the landing can drop a language without a failing test, and the public page can misstate the number of games.
**Expected:** One translation table (or a parity test over T).  
**Actual:** Two tables; only one tested.

**Fix (S):** Move the landing strings into lib/i18n.ts (or add a parity test for T) and derive the game count from GAMES.length.
**Test:** `apps/web/src/lib/i18n.test.ts` (passing)
**Also at:** `apps/web/src/landing.tsx:44 gamesTitle '١٤ لعبة...' / '14 games...' (static)`, `apps/web/src/lib/games-catalog.ts:1-3 says 16 games`, `apps/web/src/lib/i18n.test.ts (checks only lib/i18n.ts keys)`, `apps/web/src/landing.tsx inline aria-label ternary at the 'Video: platform tour' media slot (duplicates T)`

### A11Y-025 — Numerals: static Arabic copy uses Arabic-Indic digits, live counts use Western digits, and dates depend on the browser
*Low · Likely · i18n: number formats (Arabic digits policy) · web · `apps/web/src/lib/i18n.ts:16`*

**Impact:** The same Arabic screen mixes digit styles, which looks inconsistent and can confuse readers who expect one style. Dates may show a different calendar on some devices.
**Expected:** One documented digit and calendar policy, applied through Intl with an explicit numberingSystem and calendar.  
**Actual:** Mixed.

**Fix (S):** Pick one policy (Western digits are the simplest; keep them everywhere). Replace hard-coded Arabic-Indic copy with interpolated numbers. For dates, use Intl.DateTimeFormat('ar', { calendar: 'gregory', numberingSystem: 'latn' }).
**Also at:** `apps/web/src/landing.tsx:44 '١٤ لعبة'`, `apps/web/src/App.tsx:190 toLocaleDateString(lang === 'ar' ? 'ar' : 'en') (digits and calendar depend on the browser)`, `i18n.ts:621 '{n} من {max}' uses Western digits from the variable`

### A11Y-026 — Arabic register and address form are mixed (singular 'افتح' and plural 'افتحوا'; dialect and MSA in the same screens)
*Low · Likely · i18n: translation quality and consistency (owner decision) · web · `apps/web/src/lib/i18n.ts:9`*

**Impact:** Arabic readers see an inconsistent voice and address form. This is a quality issue for a first-class language, not a defect of meaning.
**Expected:** One register (for example informal singular 'أنت' everywhere, or formal plural) and one dialect or MSA choice, set in a style note.  
**Actual:** Mixed.

**Fix (M):** Write a short Arabic style note (register, address form, dialect or MSA) and review the strings against it. Owner decision required; this finding is not a bug fix.
**Also at:** `i18n.ts:462 lobbySub 'افتحوا الرابط أو امسحوا الرمز بهواتفكم' (plural address)`, `i18n.ts:237 flYourTurn 'دورك! اكتب جواب واحد' (singular address)`, `i18n.ts:422 auOutbid 'زايد عليك' (dialect) beside 'أعلى مزايدة' (MSA)`, `landing.tsx Arabic copy mixes 'شي' (dialect) with MSA elsewhere in the same page`

### A11Y-027 — RTL results: rank '1.' renders after the name in Arabic, and the podium is read 2nd, 1st, 3rd
*Low · Likely · WCAG 2.2 1.3.2 Meaningful Sequence (A); bidi text · web · `apps/web/src/results.tsx:39`*

**Impact:** The rank is harder to read at a glance on the results screen in Arabic. A screen-reader user hears the podium out of order.
**Expected:** Rank first, in logical order, with the isolation of the number (bdi or dir on the number).  
**Actual:** Predicted mixed order; podium read 2-1-3.

**Fix (S):** Wrap the rank in <bdi dir="ltr">{rank}</bdi> followed by a separator, and render the podium in DOM order 1st, 2nd, 3rd with CSS order for the visual layout.
**Test:** `apps/web/src/a11y-labels.test.ts` (passing)
**Also at:** `results.tsx:57 (phone ranked list)`, `App.tsx:208 (history detail)`, `results.tsx:17-18, 23 (podium DOM order 2nd, 1st, 3rd)`

### A11Y-028 — Arabic typography: negative letter-spacing on the Arabic app name, 1.1 line height on Arabic headlines, body line height not set
*Low · Likely · i18n: Arabic typography (line height, letter spacing) · web · `apps/web/src/index.css:44`*

**Impact:** Arabic headlines can clip diacritics or look cramped; body text is denser than the Arabic reference recommends. Low impact on comprehension.
**Expected:** No letter-spacing on Arabic; line height at least 1.5 for Arabic body text and at least 1.3 for headings.  
**Actual:** Negative spacing on the Arabic brand; 1.1 on headlines; body unset.

**Fix (S):** Set letter-spacing: 0 on Arabic brand (or use :lang(ar) rules); set body line-height 1.5 and :lang(ar) headings 1.3; verify on device.
**Also at:** `index.css:324 .tv-headline line-height 1.1 (Arabic lobby headline)`, `index.css:66 .tv-code line-height 1 (code: LTR, fine)`, `index.css:18-22 body: no line-height (browser normal); the reference asks for at least 1.5 for Arabic body text`

### A11Y-029 — Two skip links on every app screen (both first in tab order, both target #main)
*Low · Likely · WCAG 2.2 2.4.1 Bypass Blocks (A) (hygiene) · web · `apps/web/src/main.tsx:21`*

**Impact:** Keyboard and switch users have to Tab past a duplicate link on every screen. Minor, but it is a visible defect in the bypass mechanism.
**Expected:** One skip link as the first stop.  
**Actual:** Two skip links.

**Fix (S):** Keep the link in main.tsx (it is outside the app and always rendered) and delete the one in App.tsx:49.
**Also at:** `apps/web/src/App.tsx:49 (second a.skip-link inside the screen() wrapper)`

### A11Y-030 — Arabic landing kicker reads as unclear copy ('ألعاب الجليس بعدت والمجموعات')
*Low · Likely · i18n: translation quality (Arabic is first-class; judged on quality, not presence) · web · `apps/web/src/lib/i18n/landing.ts:6`*

**Impact:** The first line a new Arabic visitor reads on the public page is unclear, which weakens trust in the product's Arabic copy.
**Expected:** A clear, idiomatic Arabic kicker, reviewed by a native speaker.  
**Actual:** Unclear phrasing.

**Fix (S):** Have a native Arabic reviewer rewrite the kicker in the landing string table and keep the parity test passing.

### ARCH-012 — Usernames are normalised inconsistently: case-sensitive uniqueness, and sign-in does not trim what registration trimmed
*Low · Likely · Data model (identity) · backend · `apps/server/src/accounts.ts:89`*

**Impact:** Duplicate-looking accounts, and sign-in failures for a user who types an extra space. The lockout counter is shared across case variants, but the account lookup is not.
**Expected:** One normalisation rule for uniqueness, lookup and rate limit  
**Actual:** Three different rules

**Fix (S):** Define normaliseUsername() once (trim, lowercase) and use it for register, lookup and the rate-limit key. Make the column unique with COLLATE NOCASE in a migration, after checking for existing case-duplicates.
**Test:** `apps/server/src/security/username-case.test.ts` (passing)
**Also at:** `apps/server/src/accounts.ts:64 (register trims, keeps case)`, `apps/server/src/accounts.ts:85 (rate-limit key lowercases and trims)`, `apps/server/migrations/0002_accounts.sql (username TEXT UNIQUE, no COLLATE NOCASE)`

### ARCH-028 — Host-settings slugs are looked up with non-null assertions at module load, so a renamed slug breaks the whole web app
*Low · Likely · ISO 25010 Reliability · web · `apps/web/src/games.tsx:51`*

**Impact:** A typo in host-settings.json or a renamed slug makes the whole web app fail on import, not just one game.
**Expected:** A missing config entry shows a clear error or a default for that game only.  
**Actual:** Missing entry throws at import time (to confirm with a local test).

**Fix (S):** Parse host-settings through a zod schema keyed by slug and fail the unit test on a missing slug; remove the non-null assertions.
**Test:** `apps/web/src/lib/host-settings.test.ts` (passing)
**Also at:** `apps/web/src/lib/host-settings.json`

### ARCH-029 — Drawing state is saved as one snapshot per action, and strokes can grow it to hundreds of kilobytes
*Low · Likely · ISO 25010 Performance efficiency · backend · `packages/games/drawing/src/index.ts:98`*

**Impact:** Long drawing rounds rewrite a large value on each stroke, adding latency and write cost on the free plan.
**Expected:** Strokes stored apart from the game snapshot, or a byte cap per round.  
**Actual:** Whole-state snapshot per action including all strokes.

**Fix (M):** Cap bytes per round and store strokes in their own key or table; measure a worst-case round in a local run.
**Test:** `packages/games/drawing/src/drawing.test.ts` (passing)
**Also at:** `apps/server/src/room.ts:94-99 (saveGame)`

### ARCH-041 — Nine duplicated 6-line blocks across games and the web (board-quiz and seen-jeem; charades and who-am-i screens)
*Low · Likely · ISO 25010 Maintainability (duplication) · all · `packages/games/board-quiz/src/index.ts:1`*

**Impact:** Fixes to board or question logic need the same edit in two places, and the copies already drift in the games that share them.
**Expected:** Shared helpers in engine or a web lib for the repeated blocks.  
**Actual:** Copied blocks.

**Fix (S):** Extract the repeated blocks into the engine (games) or a web lib (screens). Measure with jscpd when it is approved.
**Test:** `none` (none)
**Also at:** `packages/games/seen-jeem/src/index.ts (5 shared blocks with board-quiz)`, `apps/web/src/charades.tsx and apps/web/src/who-am-i.tsx (4 shared blocks)`

### OPS-017 — Config gaps: workers.dev hostname not disabled, PUBLIC_ORIGIN optional, ADMIN_PIN declared but unused
*Low · Likely · Config · infra · `apps/server/wrangler.toml:1`*

**Impact:** A second public origin serves the API outside the zone's protections, and OAuth misconfiguration shows up only when someone signs in.
**Expected:** workers_dev = false (or documented as intentional), PUBLIC_ORIGIN required in production, unused variable names removed, and config validated at first request with a clear log line.  
**Actual:** Defaults left in place.

**Fix (S):** Set workers_dev = false in wrangler.toml, make PUBLIC_ORIGIN mandatory in production, remove ADMIN_PIN from Env, and fail fast with a logged message when required config is missing.
**Test:** `apps/server/src/security/admin-unlock.test.ts` (none)
**Also at:** `apps/server/src/accounts.ts:118 and :127 (redirect falls back to the request origin when PUBLIC_ORIGIN is unset)`, `apps/server/src/index.ts:8 (ADMIN_PIN declared, no reader)`

### OPS-030 — Room codes, which are join credentials, reach Workers Logs and analytics URLs
*Low · Likely · Observability / privacy · api · `apps/server/src/index.ts:89`*

**Impact:** The code lets someone join a room that is still open (12 hours idle). Logs are kept 7 days, and the analytics project keeps URLs. Exposure is short-lived and limited, but it is a credential in a log.
**Expected:** Credentials never appear in logs or analytics.  
**Actual:** The room code is in logged paths and in analytics page URLs.

**Fix (S):** Log the path with the room code replaced by '[code]' (a regex in index.ts before the log line). In analytics, strip /join/<code> from the URL (the SDK's URL enrichment has a filter option), or disable URL enrichment.
**Test:** `apps/server/src/index.test.ts` (none)

### OPS-034 — Account deletion is not atomic: the room and game-row steps run before the batch, so a failure leaves a partial deletion
*Low · Likely · Data integrity / privacy · api · `apps/server/src/accounts.ts:223`*

**Impact:** The player is told the deletion failed, but part of the data may already be changed. The user can retry (the steps are idempotent), but if they do not, the account stays with a live session.
**Expected:** Deletion either completes or changes nothing, and the response says which.  
**Actual:** A failure in the middle leaves a partial deletion with a live session.

**Fix (S):** Move the saved_games UPDATEs into the same batch as the deletes (D1 batch is one transaction), and call the room forget steps after the batch succeeds.
**Test:** `apps/server/src/security/forget-user.test.ts` (none)

### PERF-011 — Expired sessions are never deleted, and deleting an account scans sessions without an index on user_id
*Low · Likely · Unbounded table growth and missing index (budgets: DB storage; list/write ≤500 ms) · backend · `apps/server/src/accounts.ts:193`*

**Impact:** Session rows grow by one per sign-in for 30 days and are never removed after expiry. Delete-my-data scans the whole sessions table. Low impact today; grows with use.
**Expected:** Expired sessions removed; user_id indexed  
**Actual:** Expired rows kept forever; full scan on account delete

**Fix (S):** Add CREATE INDEX sessions_user ON sessions(user_id) and CREATE INDEX sessions_expiry ON sessions(expires_at). Delete expired rows in startSession (DELETE ... WHERE expires_at < ?).
**Also at:** `apps/server/migrations/0002_accounts.sql (sessions has PRIMARY KEY token_hash, no index on user_id or expires_at)`, `apps/server/src/accounts.ts:10 (startSession inserts one row per sign-in; currentUser filters by expires_at but nothing deletes expired rows)`

### PERF-016 — The 12-hour idle expiry runs only when a room is touched: abandoned rooms keep their storage forever
*Low · Likely · Storage growth (budgets: DO storage; the product rule is 12-hour expiry) · backend · `apps/server/src/room.ts:102`*

**Impact:** Storage for every abandoned room (random codes, never reopened) stays. Reclaims only when the same code comes back. Slow growth against the free storage cap; no user-visible effect.
**Expected:** Idle rooms deleted by an alarm after 12 h, or storage bounded by design  
**Actual:** Lazy expiry only; storage never reclaimed for unused codes

**Fix (S):** Schedule a DO alarm at the last activity time + 12 h (setAlarm) that calls deleteAll when no sockets are open. Alarms are the supported mechanism for DO cleanup; check they are available on the free plan before relying on them (not verified in this pass).
**Test:** `apps/server/src/room-idle.test.ts` (passing)
**Also at:** `packages/engine/src/expiry.ts (roomExpired is a pure check)`, `apps/server/src/room.ts:124 and :130 (expireIfIdle runs only on /exists and WebSocket upgrade)`

### PERF-021 — The Letters word list (3.39 MB text, 672 kB gzip) is fetched by the Room Durable Object once per isolate on the first word check
*Low · Likely · Worker data loading and subrequest/memory cost (Workers Free: 128 MB per isolate, 50 subrequests per request) · backend · `apps/server/src/room.ts:17`*

**Impact:** Each cold Room isolate that plays Letters downloads and decodes about 3.4 MB of text into memory before the first word check. Costs CPU and memory on the 10 ms and 128 MB Free limits, not measured in workerd. Other games are not affected.
**Expected:** Word check cost bounded and measured; list kept in a form that is cheap to load per isolate  
**Actual:** About 3.4 MB of text loaded per isolate on first use

**Fix (M):** Measure the first-check CPU and memory in workerd. If high, store the list in a D1 table or as a static asset read by range (bisection over bytes using a Range request), or as per-letter sorted shards loaded on demand.
**Test:** `packages/games/letters/src/dictionary.test.ts` (none)
**Also at:** `apps/web/public/dictionary.txt (3,392,200 B raw, 672,370 B gzip -9)`, `packages/games/letters/src/dictionary.ts:1-4 (comment: the full list is fetched, not bundled)`

### PERF-022 — The daily cron deletes all expired sessions in one unbounded statement, while sign-in prunes only 50 per call
*Low · Likely · Write size per request (D1 statement size and rows written; budgets: DB writes bounded) · backend · `apps/server/src/index.ts:103`*

**Impact:** On a day with a large backlog of expired sessions, one statement deletes all of them, which can run long and count against row-write limits in one go. Low: the daily backlog is small at current use.
**Expected:** Cleanup in bounded batches  
**Actual:** Single unbounded DELETE

**Fix (S):** Batch the cron delete with LIMIT (for example 1000) and loop a fixed number of times, or rely on the existing 50-row prune plus a bounded cron batch.
**Test:** `apps/server/src/session-prune.test.ts` (passing)
**Also at:** `apps/server/src/accounts.ts:17 (startSession prunes LIMIT 50)`

### QA-004 — Google sign-in creates an account with no Google id when Google's user-info call fails
*Low · Likely · Code-level: missing error handling in the Google callback · web · `apps/server/src/accounts.ts:133`*

**Impact:** If Google returns an error body, a session is created for a user row with no Google id. The row cannot be linked to a Google account later and can stack up as orphan accounts. Real D1 may throw here instead (500), which is a worse answer for the player.
**Expected:** No account created; a clear error (for example 502 google_exchange_failed) and no session.  
**Actual:** Session created (302) for a user row with google_sub undefined.

**Fix (S):** Check both fetch responses are ok and that info.sub is a non-empty string before creating a user; return 502 otherwise.
**Test:** `apps/server/src/accounts.assurance.test.ts` (passing)
**Also at:** `apps/server/src/accounts.ts:132 (token response not checked for access_token)`

### QA-011 — Team names are Arabic-only literals in game state; English players see Arabic team labels
*Low · Likely · i18n: every UI string through the ar/en dictionary (CLAUDE.md) · web · `packages/games/charades/src/index.ts:47`*

**Impact:** English-language groups see 'الفريق 1' as team names during these games. Small, but a direct break of the i18n rule.
**Expected:** Team labels follow the viewer's language (for example 'Team 1' / 'الفريق 1').  
**Actual:** Team name is stored as Arabic text in the state and sent to both languages.

**Fix (S):** Store the team index and render the label in the view layer through the dictionary, or store {ar,en} names as dakheel does.
**Test:** `none` (none)
**Also at:** `packages/games/one-hint/src/index.ts:57`, `packages/games/five-right/src/index.ts:40`, `packages/games/board-quiz/src/index.ts:87 (fallback names)`

### QA-013 — Room codes are generated with Math.random, which is not a secure random source
*Low · Likely · Secure randomness (room code as the only join gate) · all · `packages/shared/src/index.ts:38`*

**Impact:** Codes are the only gate to a room (with QA-007 it is the whole access check). Math.random output is predictable from a few observed values, so codes are easier to guess than necessary.
**Expected:** Room codes come from crypto.getRandomValues with unbiased sampling.  
**Actual:** Math.random default.

**Fix (S):** Use crypto.getRandomValues with rejection sampling in generateRoomCode and keep the random parameter for tests.
**Test:** `packages/shared/src/index.test.ts` (passing)
**Also at:** `apps/web/src/App.tsx:169 (calls generateRoomCode() with the default)`

### SEC-005 — Login timing reveals whether a username exists
*Low · Likely · OWASP A07; CWE-203; ASVS V2.2.2 · backend · `apps/server/src/accounts.ts:96`*

**Impact:** Lets an attacker list valid usernames, feeding SEC-002 and phishing.
**Expected:** Similar work for both cases  
**Actual:** Unknown username returns without PBKDF2

**Fix (S):** When the user is missing, run hashPassword(password, FIXED_DUMMY_SALT) before returning 401.
**Test:** `none` (none)

### SEC-006 — Open game sockets keep signed-in access after logout or account deletion
*Low · Likely · OWASP A07; ASVS V3.3.1; privacy (delete my data) · backend · `apps/server/src/room.ts:135`*

**Impact:** After 'delete my data' or logout, an open tab keeps its seat and can keep acting until it disconnects.
**Expected:** Socket closed or refused after the session ends  
**Actual:** Socket remains usable until reconnect

**Fix (M):** Store sessionExpiresAt in the attachment and re-check per message, or close sockets with that userId on logout and deletion.
**Test:** `apps/server/src/security/sign-out-sockets.test.ts` (passing)
**Also at:** `apps/server/src/index.ts:43-48 (session checked only at upgrade)`, `apps/server/src/accounts.ts:185-198 (deleteAccount removes sessions but not sockets)`

### SEC-007 — Any signed-in user can check whether a room code is live (existence oracle, no rate limit)
*Low · Likely · OWASP A01 (information disclosure); API4:2023 · backend · `apps/server/src/index.ts:33`*

**Impact:** Lets a signed-in user find live rooms to attack with SEC-001. Low on its own.
**Expected:** No existence oracle, or a rate limit  
**Actual:** Unlimited oracle for signed-in users

**Fix (S):** Rate-limit per account, or let the join screen report 'room not found' after the socket connects.
**Test:** `apps/server/src/security/room-check-limit.test.ts` (passing)
**Also at:** `apps/server/src/room.ts:123 (/exists handler)`

### SEC-008 — Usernames are case-sensitive at login and register at HEAD, so 'Alice' and 'alice' can be separate accounts
*Low · Likely · OWASP A07 (account identity); CWE-178 · backend · `apps/server/src/accounts.ts:93`*

**Impact:** Lookalike accounts can mislead players in the same room.
**Expected:** One canonical account per case-insensitive name  
**Actual:** Two accounts at HEAD

**Fix (S):** Commit the lower(username) fix, add a unique index on lower(username) (migration needs owner approval).
**Test:** `apps/server/src/security/username-case.test.ts` (passing)
**Also at:** `apps/server/migrations/0002_accounts.sql (username UNIQUE, binary collation)`

### SEC-009 — Dependency advisories: zod (shipped in the Worker via @pingo/shared) has a memory-exhaustion advisory; most others are dev tooling
*Low · Likely · OWASP A06 Vulnerable and Outdated Components; CWE-1395 · all · `pnpm-lock.yaml:1`*

**Impact:** A signed-in player could send very large parsed messages to a room; reachability and Worker memory limits unchecked. Dev-tool advisories affect build machines, not users.
**Expected:** No open high or critical advisory in shipped runtime dependencies  
**Actual:** Not triaged for reachability

**Fix (S):** Bump zod in shared to a fixed version after checking API compatibility; bump vite/vitest in a separate commit.
**Test:** `none` (none)
**Also at:** `packages/shared/package.json (zod ^3.23.8 runtime dependency)`

### SEC-020 — Non-host screens receive the TV host view; there is no spectator view, so any future TV-only field reaches every socket
*Low · Likely · OWASP A01 Broken Access Control (information exposure); CWE-200; CLAUDE.md rule on hidden information · backend · `apps/server/src/room.ts:290`*

**Impact:** No current leak found. The exposure is structural: a TV-only field added later (a secret word, a role, a hand) would reach every guest in the room, because the watch path is open to any signed-in or guest socket.
**Expected:** Non-host viewers get a spectatorView that shows only public information, and a test per game proves no hidden field is in it  
**Actual:** Every screen gets hostView; no per-game test covers it

**Fix (M):** Add spectatorView per game (or a generic filter) and route watch sockets that do not hold the host token to it. Add a test per game that the spectator view has no role, hand, word or answer before reveal.
**Test:** `none` (none)
**Also at:** `apps/server/src/room.ts:478-480 (any watch token becomes a screen)`, `apps/server/src/room.ts:388-405 (broadcast builds the view for every socket)`, `apps/server/src/games.ts:348 (hostViewOf)`

### ARCH-015 — Opinion: game ids, cover file names and package names use three different naming styles
*Info · Confirmed · Cohesion and naming · all · `apps/web/src/lib/games-catalog.ts:9`*

**Impact:** Opinion: harmless today, but it makes grep-based discovery (ARCH-001) harder. Fixing it would be cheap once the registry exists.
**Expected:** One id per game used everywhere, with the cover and package derived from it  
**Actual:** Four names for seenJeem

**Fix (S):** Opinion: derive cover and file names from the registry id when ARCH-001 is done. Do not rename now.
**Test:** `none` (none)
**Also at:** `apps/web/src/lib/games-catalog.ts:19 (seenJeem uses cover answer-right)`, `packages/games/seen-jeem (package name game-seen-jeem)`

### ARCH-033 — Room codes default to Math.random in the shared package
*Info · Confirmed · OWASP A02 Cryptographic Failures (cross-ref SEC) · all · `packages/shared/src/index.ts:38`*

**Impact:** If codes are predictable, a logged-in user can guess a room code and join or watch.
**Expected:** Room codes come from a CSPRNG (crypto.getRandomValues) on the server.  
**Actual:** Codes come from a default Math.random parameter.

**Fix (S):** Generate codes with crypto.getRandomValues; keep the injectable parameter for tests. Opinion: the security role should decide severity.
**Test:** `packages/shared/src/index.test.ts` (passing)

### ARCH-034 — No CI workflow and no architecture-fitness tests guard the layering rules
*Info · Confirmed · ISO 25010 Maintainability (regression guard) · all · `package.json:1`*

**Impact:** The clean layering the code has today is not protected from regression.
**Expected:** A test or lint rule fails when engine or games import DOM, Cloudflare or React code.  
**Actual:** Rules hold by convention only.

**Fix (S):** Add a vitest test that scans the import graph of packages/engine and packages/games for forbidden imports, and wire pnpm ci into a workflow when the owner approves CI changes.
**Test:** `apps/server/src/architecture-rules.test.ts` (passing)

### OPS-020 — No secret values found in tracked files; secret and variable names recorded for the deploy checklist
*Info · Confirmed · Secrets / config · infra · `apps/server/wrangler.toml:1`*

**Impact:** No committed credential was found. Production configuration still needs to be verified by the owner.
**Expected:** No secrets in git; required names documented.  
**Actual:** Matches expectation for tracked files.

**Fix (S):** Keep as is. Add the names above to a .env.example-style list in README so the deploy checklist is complete.
**Also at:** `apps/server/src/index.ts:5-11 (Env names)`, `apps/web/.env.local (present, gitignored, value not read)`

### OPS-021 — Free-tier rule: no paid feature found in the infrastructure config
*Info · Confirmed · Free-tier rule · infra · `apps/server/wrangler.toml:1`*

**Impact:** No paid service is wired in. The free-plan limits are the real operational risk.
**Expected:** Only free features in use.  
**Actual:** Matches expectation.

**Fix (S):** None needed. Re-check when a new binding is added.

### SEC-011 — Info: no Origin check on WebSocket upgrade; Google OAuth state cookie not cleared; unused ADMIN_PIN binding
*Info · Confirmed · OWASP A05 Security Misconfiguration; CWE-1385 · backend · `apps/server/src/index.ts:43`*

**Impact:** Defence in depth only.
**Expected:** Origin checked on /ws; OAuth state cookie cleared after use; dead config removed  
**Actual:** Not checked, not cleared, unused

**Fix (S):** Add an Origin allowlist on the /ws upgrade; clear pingo_oauth on callback; remove ADMIN_PIN if unused.
**Test:** `apps/server/src/security/hardening.test.ts` (passing)
**Also at:** `apps/server/src/accounts.ts:149 (pingo_oauth cookie not cleared)`, `apps/server/src/index.ts:8 (ADMIN_PIN declared, unused)`

### QA-005 — Sign-in timing reveals whether a username exists (unknown users skip the password hash)
*Info · Likely · OWASP A07 Identification and Authentication Failures (username enumeration) · api · `apps/server/src/accounts.ts:91`*

**Impact:** Someone can tell which usernames exist by timing sign-in attempts. Low on its own, since the usernames are public in games.
**Expected:** Similar response time either way (run a dummy hash for unknown users).  
**Actual:** Not measured. Code path suggests an unknown user returns faster.

**Fix (S):** Run hashPassword against a fixed dummy salt when the user is not found.
**Test:** `none` (none)

## Coverage

| Area | Platform | Level | Notes |
|---|---|---|---|
| Accessibility, i18n & RTL | web | Code-reviewed only | Live audit needs a browser and assistive technology, which this run did not have. Phone (iPhone Safari, Android Chrome) and TV browser layouts were not rendered. Not checked: VoiceOver, TalkBack, NVDA, 200% and 400% reflow, Dynamic Type, reduced motion in a real browser, axe-core run, full Arabic typography by eye, native Arabic copy review. |
| Accessibility, i18n & RTL | ios | Not covered | No native iOS app in the repository (stack detection lists web and infra only). Dart files exist (2) but no Flutter app was found; not reviewed. |
| Accessibility, i18n & RTL | android | Not covered | No native Android app in the repository (stack detection lists web and infra only). Not reviewed. |
| Accessibility, i18n & RTL | flutter | Not covered | Only 2 Dart files found and no Flutter application in the run's stack detection. Not reviewed. |
| Accessibility, i18n & RTL | react-native | Not covered | No React Native code in the repository. Not reviewed. |
| API, data & DevOps | api | Code-reviewed only | Code-only scope: no staging host was named by the owner, production is out of scope, and migrations may not be run. Static trace only. |
| API, data & DevOps | web | Code-reviewed only | Code-only scope. The web role owns the UI tests; this role checked only the API and data contract the web app depends on. |
| API, data & DevOps | infra | Code-reviewed only | Code-only scope: no GitHub or Cloudflare settings were read or changed, no deploy was run, and no backup or export was taken. actionlint and hadolint are not installed. |
| API, data & DevOps | mobile | Not covered | The repo has no native iOS or Android app (apps/ holds server and web only), so there is no mobile signing, store release or local mobile data migration to review. |
| Architecture & data model | web | Code-reviewed only | No dev server or build in this environment (no node_modules; vitest and Playwright unavailable). Live architecture checks (bundle analysis, runtime dependency loading) not run. |
| Architecture & data model | server API and Room Durable Object | Code-reviewed only | No local Worker run and no Durable Object test run: the suites need node_modules, which is not installed. The watch-path finding needs a local socket repro (Vitest with the FakeSocket harness) before it can be called Confirmed. |
| Architecture & data model | packages (engine, games, content, shared) | Code-reviewed only | lizard, dependency-cruiser, madge and jscpd are not installed (not installed on purpose: no installs in this run). The python scans in evidence/ replace them and are approximate: no cyclomatic complexity and no clone-token metrics. |
| Architecture & data model | data model (D1 migrations 0001 to 0014, pending copy) | Code-reviewed only | No query was run against D1 (remote or local), so no EXPLAIN QUERY PLAN and no row counts were taken. ERD built from migrations, not from a live schema dump. |
| Architecture & data model | infra and CI (Cloudflare Pages, Workers, GitHub Actions) | Not covered | Out of the architecture role's depth for this run; no deploy or config review was requested beyond the layering rules. |
| Business & UX validation | web | Code-reviewed only | Journeys traced in code: landing, join by code/QR, host lobby and TV controls, Answer Right, Fill the List, Mafia setup. Vitest run this session: apps/web landing-names, games-catalog, i18n and errors tests (16 tests passed). Game packages run: mafia 51, fill-the-list 9, dakheel 14, seen-jeem 32 (all passed). No browser run: Playwright not started (stale install, no dev server). Mobile phones and TV browsers not exercised; no RTL visual check. |
| Business & UX validation | api | Code-reviewed only | Server Vitest run with a scratch zod 4 alias (outside the repo): guest-join 2, admin-unlock 4, login-limiter 9, delete-login-rows 1, account-history-paging 3, room-intents 12 (31 passed). Business probe tests in .assurance/20261208-2338/tests/business/business-rules.test.ts (run command in tests/business/vitest.zod4.note.txt): 2 failing (BR-05 name length, UC-05 kick rejoin) = proofs of open findings; BR-02 characterisation passes (accepted trade-off). No live server, no D1 inspection, no load. |
| Business & UX validation | infra | Not covered | Cloudflare Workers, Pages and D1 deployment, Workers Logs retention and the Amplitude consent path were not reviewed for business rules (out of scope for code-only; owner checks listed in BIZ-004). |
| Performance & reliability | web | Code-reviewed only | No live browser profile in this pass; Lighthouse not installed (do not install without approval). |
| Performance & reliability | backend | Code-reviewed only | Stale local install; no approval to install. workerd CPU and cold-start not measured. |
| Performance & reliability | infra | Code-reviewed only | No wrangler dev run (needs approval to start services). |
| Performance & reliability | load and soak (all platforms) | Not covered | Load, stress and soak tests were not approved (no host, rate or duration given). Not approved in this run. |
| Performance & reliability | Lighthouse (mobile and desktop profiles) | Not covered | Lighthouse is not installed. Installing needs approval. |
| Performance & reliability | phones and TV browsers (low-end Android, iPhone Safari, TV at 3 m) | Not covered | No devices or emulators started for this run; no staging host was named. |
| Performance & reliability | native mobile apps (iOS, Android) | Not covered | Out of scope for this run. |
| QA & functional | web | Code-reviewed only | Unit and component tests run locally: apps/web 19 files, 124/124 passed (includes landing parity test for QA-012, username input attributes, join and home screens). No live browser run. Playwright browser suite is NOT covered in this run (see the 'all' browser entry). |
| QA & functional | api | Code-reviewed only | apps/server Vitest with the zod 4 alias config (/private/tmp/claude-501/scratchpad/vitest.perf.config.mjs): 48 files, 197/197 passed. Account, login-limiter, username-case, room-check-guest, seat-ids and Google callback tests all pass. New file apps/server/src/accounts.qa-run2.assurance.test.ts: 3 passed, 2 failed (QA-016 username-wide sign-in limit, QA-017 emoji cut in display name). Handler tests run against in-memory D1 and LIMITER stand-ins, not live Workers or D1. Caveat: under the default install (zod 3 resolved) 41 of 48 server files fail to load (environment, not a finding); 15 tests run then. |
| QA & functional | backend | Code-reviewed only | Room Durable Object: apps/server/src/room.test.ts 8/8 and arch-room.test.ts 5/5 pass (joining, seats, host permissions, kick block, host controls); .assurance probe suite room-flow.qa.test.ts 6/6 passes with the zod alias (Dakheel and Mafia history, Room intents). Not covered: no WebSocket-level test of the Durable Object (lobby broadcast through sockets, reconnect, duplicate join over the socket, alarms in a real runtime). Reason: no live runtime (wrangler dev not started). This is why QA-010 is reopened as partly fixed. |
| QA & functional | all | Code-reviewed only | Shared packages with zod 4 alias (/private/tmp/claude-501/scratchpad/vitest.shared.config.mjs): packages/shared 3 files, 12/12 passed (includes generateRoomCode default-random test for QA-013). Default install: 2 files fail to load (zod environment). packages/engine 5 files 37/37; packages/content 1/1; packages/games 24 files, 327/327 passed across the 16 games (not the 180 tests in the earlier context pack, which is stale). typecheck: engine, content and all 16 game packages 0 errors. |
| QA & functional | infra | Not covered | Cloudflare Workers, Pages and D1 were not started or deployed here: no wrangler dev, no migrations applied (apps/server/migrations 0001-0014 not run against a local D1), no deployment checks. Workers 4 upgrade excluded by the owner. Production not tested (out of scope). |
| QA & functional | all (browser E2E) | Not covered | Playwright cannot run here: the dev servers cannot start on the stale install (zod 3 resolved, minimumReleaseAge blocks @amplitude until 9 Dec). tests/browser/*.spec.mjs not executed; QA-006 (browser suite red) stays unverified. Do not read the earlier 39/39 clean-run log as this run's result. |
| QA & functional | ios | Not covered | No native iOS app in scope for this run. Phone browsers (iPhone Safari) were not exercised live; no device or simulator used. |
| QA & functional | android | Not covered | No native Android app in scope for this run. Cheap Android Chrome was not exercised live; no emulator used. |
| QA & functional | typecheck | Code-reviewed only | tsc --noEmit: engine, content and the 16 game packages 0 errors. apps/web 5 errors and packages/shared 5 errors, all in packages/shared/src/index.ts (zod 3 resolved: 'config' export and z.uuid). apps/server 7 errors: the same 5 from shared plus 2 at src/room.ts:510 and :513 (implicit any when indexing the game adapter record). The room.ts pair is not yet proven to be environment; re-check on a clean install before treating it as a finding. Caveat: not a finding for shared and server zod errors. |
| Security | web | Code-reviewed only | Read apps/web/public/_headers (CSP, frame-ancestors none, nosniff, Referrer-Policy, Permissions-Policy), apps/web/index.html, apps/web/src/main.tsx analytics config, and the three HTML sinks (costumes.ts:69, pingo-host/index.tsx:101, pingo-mark/index.tsx:45); the sinks take only static SVG constants, typed keys and a sanitised useId. Unit tests run: security-headers.test.ts (4) and analytics.test.ts (7), 11 pass. Scanner SCAN-002, SCAN-004, SCAN-005 and SCAN-006 dismissed as false positives on this basis. Not covered live: deployed headers and HSTS, the consent banner in a browser, session replay or Amplitude requests, and the Playwright suite (tests/browser, not run: stale install). |
| Security | backend | Code-reviewed only | Code read: apps/server/src/accounts.ts, auth.ts, login-limiter.ts, index.ts (routing, WebSocket origin, /api/rooms), room.ts (all message handlers, sends, alarms, forget and signout routes), packages/engine/src/lobby.ts (join, kick, host), packages/shared/src/index.ts (ClientMessage), all 17 hostView and the playerView of 10 game modules (auction, five-right, scale, board-quiz, fill-the-list, word-chain and charades playerViews not read in detail). Executed in-process, not live: apps/server Vitest suite (49 files, 202 tests, zod 4 alias: 200 pass; the 2 failures are QA-016/QA-017 in an untracked file owned by another role), the baseline proofs from run 20261201-0145 (old harness: 10 of 16 fail for harness reasons), and 9 new proof tests in tests/security (5 pass, 4 fail = SEC-016, SEC-017, SEC-018 x2). CORS: no Access-Control headers in the repo (same-origin API). CSRF: session cookie is SameSite=Lax and POST bodies are JSON. Not covered live: rate limits against the deployed Worker, Origin behaviour on the live site, the Google OAuth flow (third party, out of scope), D1 data at rest, and the staging Worker. Not covered: the legacy guest-seat transition in a live room (SEC-012 residual). |
| Security | infra | Code-reviewed only | Read apps/server/wrangler.toml (names only; the values were redacted and not recorded), .github/workflows/ci.yml and deploy.yml, the .gitignore entry for apps/web/.env.local (ignored; no commit in git history, so gitleaks hit SCAN-007 is dismissed as not committed), the gitleaks redacted output, the osv and pnpm audit outputs (dependency triage: dev-only through wrangler 3, sharp and esbuild; the zod runtime is 4.6.7). Read-only GitHub API: environment production has no protection rules, repository is private. Not covered: actionlint and trivy are not installed (needs approval), no dry-run of the Worker bundle to confirm dev-only dependencies are absent, live Cloudflare zone settings (HSTS, WAF and rate-limit rules outside the repo), and the production secrets themselves (names only, by rule). |
| Security | mobile | Not covered | No native iOS or Android app in this repository. The web app is installable as a PWA (site.webmanifest only), so mobile storage, deep links, WebViews and release flags do not apply. |

## Appendix — needs verification

| ID | Severity (if confirmed) | Title | Location | Check to run |
|---|---|---|---|---|
| SCAN-007 | High | Possible secret committed: Detected a Generic API Key, potentially exposing access to various services and sensitive operations. | `apps/web/.env.local:1` | Confirm it is real; rotate it first, then remove from code and history; load from a secret store. |
| SCAN-009 | High | Vulnerable dependency @fastify/busboy@2.1.1 (GHSA-x8mw-p69m-v3mx) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-011 | High | Vulnerable dependency sharp@0.33.5 (GHSA-f88m-g3jw-g9cj) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-012 | High | Vulnerable dependency sharp@0.33.5 (GHSA-rgj7-g3m4-5g8c) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-013 | High | Vulnerable dependency sharp@0.33.5 (GHSA-wq5f-xc86-pv6w) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-014 | High | Vulnerable dependency undici@5.29.0 (GHSA-2m5v-pch6-74hx) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-024 | High | Vulnerable dependency undici@5.29.0 (GHSA-qrxm-fqhp-jwvm) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-027 | High | Vulnerable dependency undici@5.29.0 (GHSA-v9p9-hfj2-hcw8) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-028 | High | Vulnerable dependency undici@5.29.0 (GHSA-vrm6-8vpv-qv8q) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-029 | High | Vulnerable dependency undici@5.29.0 (GHSA-vxpw-j846-p89q) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-030 | High | Vulnerable dependency ws@8.18.0 (GHSA-37g9-w4hg-h9qr) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-032 | High | Vulnerable dependency ws@8.18.0 (GHSA-96hv-2xvq-fx4p) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-033 | High | Vulnerable dependency zod@3.22.3 (GHSA-mrhx-c7xc-m3w5) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-037 | High | Vulnerable npm package 1114638 (<6.24.0) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-038 | High | Vulnerable npm package 1114640 (<6.24.0) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-043 | High | Vulnerable npm package 1123259 (>=8.0.0 <8.21.0) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-044 | High | Vulnerable npm package 1124066 (<0.35.0) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-049 | High | Vulnerable npm package 1193725 (<0.35.4) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-051 | High | Vulnerable npm package 1240982 (>=1.0.0 <3.2.1) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-053 | High | Vulnerable npm package 1241331 (<0.35.5) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-054 | High | Vulnerable npm package 1243066 (<4.6.6) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-055 | High | Vulnerable npm package 1243476 (>=4.0.0 <6.29.1) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-056 | High | Vulnerable npm package 1243479 (>=4.2.1 <6.29.1) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-058 | High | Vulnerable npm package 1244534 (<6.27.0) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-059 | High | Vulnerable npm package 1251030 (>=8.0.0 <8.23.0) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| OPS-013 | Medium | Amplitude records every session with autocapture and session replay at 100% and no masking set in code | `apps/web/src/main.tsx:21` | Set the session replay privacy options to mask all text and inputs, lower sampleRate (for example 0.1), limit autocapture to page views, and update the privacy notice. |
| OPS-027 | Medium | Scheduled uptime check every 15 minutes may use up the GitHub Free Actions allowance on a private repository | `.github/workflows/uptime.yml:7` | If private: run uptime every 30 minutes or hourly, or move the check to a free monitor the owner controls. Record the decision in the runbook. If public: no allowance issue, but confirm the uptime schedule still runs. |
| PERF-012 | Medium | PBKDF2 with 50,000 iterations on every sign-in and sign-up may exceed the 10 ms Free-plan CPU limit in the Workers runtime | `apps/server/src/auth.ts:4` | Measure in workerd first. If over budget, lower the iteration count for new hashes with a version field (verify old hashes still work), or move verification to a Durable Object with more CPU headroom. Do not weaken hashing without the owner's decision. |
| SCAN-001 | Medium | This GitHub Actions workflow file uses `workflow_run` and checks out code from the incoming pull request. When using `workflow_run`, the Action runs in the cont | `.github/workflows/deploy.yml:35` | Trace data flow from source to sink; fix or mark false-positive with reason. |
| SCAN-002 | Medium | This tag is missing an 'integrity' subresource integrity attribute. The 'integrity' attribute allows for the browser to verify that externally hosted files (for | `apps/web/index.html:13` | Trace data flow from source to sink; fix or mark false-positive with reason. |
| SCAN-003 | Medium | RegExp() called with a `prop` function argument, this might allow an attacker to cause a Regular Expression Denial-of-Service (ReDoS) within your application as | `apps/web/src/a11y-css.test.ts:14` | Trace data flow from source to sink; fix or mark false-positive with reason. |
| SCAN-004 | Medium | HTML injected without sanitisation — XSS risk unless the content is trusted and sanitised (DOMPurify). | `apps/web/src/pingo-host/costumes.ts:69` | Trace data flow from source to sink; fix or mark false-positive with reason. |
| SCAN-005 | Medium | HTML injected without sanitisation — XSS risk unless the content is trusted and sanitised (DOMPurify). | `apps/web/src/pingo-host/index.tsx:95` | Trace data flow from source to sink; fix or mark false-positive with reason. |
| SCAN-006 | Medium | HTML injected without sanitisation — XSS risk unless the content is trusted and sanitised (DOMPurify). | `apps/web/src/pingo-mark/index.tsx:40` | Trace data flow from source to sink; fix or mark false-positive with reason. |
| SCAN-008 | Medium | Vulnerable dependency @fastify/busboy@2.1.1 (GHSA-gxm5-99cw-xjw9) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-010 | Medium | Vulnerable dependency esbuild@0.17.19 (GHSA-67mh-4wv8-2f99) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-015 | Medium | Vulnerable dependency undici@5.29.0 (GHSA-2mjp-6q6p-2qxm) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-017 | Medium | Vulnerable dependency undici@5.29.0 (GHSA-4992-7rv2-5pvq) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-018 | Medium | Vulnerable dependency undici@5.29.0 (GHSA-8xcm-r25x-g524) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-019 | Medium | Vulnerable dependency undici@5.29.0 (GHSA-9fm3-97px-rjf6) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-021 | Medium | Vulnerable dependency undici@5.29.0 (GHSA-g9mf-h72j-4rw9) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-022 | Medium | Vulnerable dependency undici@5.29.0 (GHSA-m8rv-5g2x-5cg5) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-023 | Medium | Vulnerable dependency undici@5.29.0 (GHSA-p88m-4jfj-68fv) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-026 | Medium | Vulnerable dependency undici@5.29.0 (GHSA-v3r7-h72x-cjcm) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-031 | Medium | Vulnerable dependency ws@8.18.0 (GHSA-58qx-3vcg-4xpx) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-034 | Medium | Vulnerable npm package 1102341 (<=0.24.2) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-035 | Medium | Vulnerable npm package 1112496 (<6.23.0) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-036 | Medium | Vulnerable npm package 1114594 (<6.24.0) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-039 | Medium | Vulnerable npm package 1114642 (<6.24.0) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-040 | Medium | Vulnerable npm package 1119108 (>=8.0.0 <8.20.1) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-041 | Medium | Vulnerable npm package 1121242 (<6.27.0) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-045 | Medium | Vulnerable npm package 1130716 (<6.28.0) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-046 | Medium | Vulnerable npm package 1130727 (<6.28.0) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-047 | Medium | Vulnerable npm package 1130732 (<6.28.0) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-052 | Medium | Vulnerable npm package 1241276 (<3.2.2) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-057 | Medium | Vulnerable npm package 1243482 (>=5.15.0 <6.29.1) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-016 | Low | Vulnerable dependency undici@5.29.0 (GHSA-35p6-xmwp-9g52) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-020 | Low | Vulnerable dependency undici@5.29.0 (GHSA-g8m3-5g58-fq7m) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-025 | Low | Vulnerable dependency undici@5.29.0 (GHSA-r53p-7pc4-xj5r) | `pnpm-lock.yaml` | Check reachability of the vulnerable function; upgrade to the fixed version; re-run tests. |
| SCAN-042 | Low | Vulnerable npm package 1121255 (<6.27.0) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-048 | Low | Vulnerable npm package 1137243 (<6.27.0) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SCAN-050 | Low | Vulnerable npm package 1240039 (<6.28.1) | `pnpm-lock.yaml` | Upgrade or replace; if transitive, use overrides/resolutions; confirm reachability. |
| SEC-021 | Low | Owner unlock with the admin PIN has no global lockout; its strength depends on a PIN length the repo does not set | `apps/server/src/accounts.ts:82` | Document the required PIN length in the README and enforce it when the secret is set (a runbook check). Add a global failed-PIN counter with a higher limit. Correct PLAN.md section on the /admin page. |
| OPS-035 | Info | Verify no saved_games rows hold seconds: the old default was seconds, and migration 0012 did not convert existing values | `apps/server/migrations/0012_saved_games_ms.sql:2` | Owner runs the read-only count. If non-zero, add an idempotent backfill migration (UPDATE ... WHERE ended_at < 100000000000), reviewed as a data change. |
| QA-008 | Info | Uncommitted login-lock change lets one username be guessed from many IP addresses (existing rate-limit test fails) | `apps/server/src/accounts.ts:89` | Keep a username-only counter (higher threshold or longer window is fine) in addition to the per-IP counter; the combined username+IP key may stay as a third, stricter key. Do not commit the change until accounts.test.ts passes. |

---
This assessment reports what was covered and how. It is not a guarantee that no other defects or vulnerabilities exist.
