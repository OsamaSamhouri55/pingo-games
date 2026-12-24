# Pingo (بينجو)

Party games platform: a shared screen (TV or laptop) plus players' phones. Arabic (RTL) is the default; English is available.
See [PLAN.md](PLAN.md) for the full plan, [CLAUDE.md](CLAUDE.md) for the rules, [docs/APP-SPEC.md](docs/APP-SPEC.md) for the screen and game spec,
and [docs/PROGRESS.md](docs/PROGRESS.md) and [docs/REMAINING.md](docs/REMAINING.md) for status.

## Layout
- `apps/web`: React + Vite frontend (TV and phone screens, setup forms, login screen).
- `apps/server`: Cloudflare Worker (`src/index.ts`) with the `Room` Durable Object (`src/room.ts`, WebSocket Hibernation),
  account routes (`src/accounts.ts`, `src/auth.ts`), and D1 migrations in `migrations/`.
- `packages/shared`: protocol types and zod schemas.
- `packages/engine`: lobby, seeded RNG, teams, answer matching, unseen-first draws.
- `packages/games/*`: one pure TypeScript package per game (rules, hidden-information views, tests).
- `tests/e2e`: socket end-to-end scripts (see its README).

## Games
Answer Right (`seen-jeem`), board quiz, Letters (tiles), Five right, Fill the list, Al-Dakheel, Charades, Who am I, Drawing,
Word chain, Secret Hitler, Mafia (human and app narrator), The Scale (المقياس), One Hint (تلميح واحد).

## Accounts and sign-in
- Players can play as guests: type a name and join by QR or link. Signing in (username and password, or Google) keeps finished games and question history. Sessions last 30 days (`pingo_session` cookie).
- Five failed sign-ins for a username or an IP within 15 minutes are refused for the rest of that window.
- Finished games are saved per logged-in player, and the questions and words they saw are remembered so they don't repeat.
- Google sign-in needs the Worker secrets `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `PUBLIC_ORIGIN`.
- Unlocking a locked username (owner) needs the Worker secret `ADMIN_PIN`: `npx wrangler secret put ADMIN_PIN`. Then `POST /api/admin/unlock` with `{"username","pin"}` clears the lock. Without it the endpoint answers 503. The PIN must be at least 10 characters; a shorter one answers 503 `admin_pin_too_short`. Wrong PINs are limited per address (5 per 10 minutes) and across all addresses (50 per hour).

## Run locally
```sh
pnpm install
cd apps/server && pnpm db:migrate:local   # first time only
pnpm dev:server                           # Worker on :8787
pnpm dev:web                              # Vite on :5173 (proxies /ws and /api)
```

## Test
```sh
pnpm -r test                              # Vitest: engine, shared, every game, server
pnpm typecheck
pnpm --filter @pingo/web build
pnpm test:browser                         # Playwright in Chromium; starts the local server and web app itself
```
Socket scripts: see [tests/e2e/README.md](tests/e2e/README.md).

## Deploy (live: pingoapp.me)
1. Migrations: `cd apps/server && npx wrangler d1 migrations apply pingo-db --remote`.
2. Worker: `cd apps/server && npx wrangler deploy`. The routes `pingoapp.me/api/*` and `pingoapp.me/ws/*` are in `wrangler.toml`.
3. Web: `VITE_WS_BASE=wss://pingoapp.me pnpm --filter @pingo/web build`, then
   `cd apps/web && npx wrangler pages deploy dist --project-name pingo-web --branch production`.
   The production branch is `production`; deploying to any other branch only creates a preview.
4. Check: `https://pingoapp.me/api/health` returns `{"ok":true,...}`.
   If something goes wrong, see [docs/runbook.md](docs/runbook.md) for the rollback and backup steps.

## Usage events

- The Room records counts and reasons for joins and games in `usage_events` (migration `0017`). No names, raw player ids or IP addresses.
- The seat id in each event is an HMAC-SHA256 hash keyed with the Worker secret `USAGE_SALT`: `npx wrangler secret put USAGE_SALT`. Without the secret the hash is stored as NULL and counts still work.
- Do not change `USAGE_SALT` once events exist: a new salt makes the old hashes impossible to match.
- Rows are kept with no automatic deletion (owner decision, 25 Dec 2026).

## Migrations (OPS-005)
- Migrations are forward-only. There are no "down" files, and D1 has no automatic rollback. Where a migration can be undone by hand, its header says how.
- Use expand, migrate, contract:
  1. **Expand:** add tables, nullable columns and indexes. Old code keeps working. Apply the migration first.
  2. **Migrate:** deploy code that writes and reads the new shape. Backfill data in batches if needed.
  3. **Contract:** drop old columns or tables only in a later release, after the owner has confirmed the data is not needed.
- Never rename or drop a column in the same release as the code that stops using it.
- Before applying to production, run the migration on a local copy: `pnpm --filter @pingo/server db:migrate:local`.

## Backup and restore (OPS-004)
What is stored in D1 (`pingo-db`): accounts (usernames, password hashes, Google IDs), sessions, saved games and the questions each player has seen.
Live room state is in Durable Objects, not D1, and expires after 12 hours idle. This procedure does not cover it.

- **Built-in point-in-time recovery:** D1 Time Travel. Check the retention window in the Cloudflare dashboard for `pingo-db`.
- **Check the restore points:** `cd apps/server && npx wrangler d1 time-travel info pingo-db --remote` (read-only).
- **Restore the live database:** `npx wrangler d1 time-travel restore pingo-db --timestamp <RFC3339>`. **This overwrites production.** Only the owner may run it, after a decision recorded in `docs/PROGRESS.md`.
- **Export a copy:** `npx wrangler d1 export pingo-db --remote --output <file>.sql` (read-only). The file contains password hashes: store it in private storage only, never in git, and delete it when no longer needed.
- **Restore drill (no live change):** create a scratch database, `npx wrangler d1 create pingo-restore-drill`, import the export with `npx wrangler d1 execute pingo-restore-drill --remote --file <file>.sql`, compare row counts for `users`, `sessions` and `saved_games`, then delete the scratch database. Each step needs the owner's approval.

**RPO and RTO:** 24 hours and 4 hours (owner decision, 4 Dec 2026). The restore drill and its result are in [docs/runbook.md](docs/runbook.md).

## Credits

- Sound effects: Kenney, kenney.nl, CC0 (see apps/web/public/sounds/LICENSE-Kenney-CC0.txt).
- The Secret Cabinet is based on Secret Hitler by Goat, Wolf & Cabbage, licensed CC BY-NC-SA 4.0. Non-commercial use only.
