# Release and rollback runbook (OPS-002)

Live: pingoapp.me. Deploy steps are in the README. This file says how to go back.

## Before every deploy

1. Note the current known-good versions in `docs/PROGRESS.md` (Worker version id, Pages deployment id).
2. If the change includes a migration, use the expand-only rule below.

## Order of a release

1. **Migrations first**, and only expand-only ones: add columns, tables and indexes; never drop or rename in the same
   release as the code that stops using them. Old code must still work against the new schema.
2. **Worker**: `cd apps/server && npx wrangler deploy`.
3. **Web (Pages)**: build, then `npx wrangler pages deploy dist --project-name pingo-web --branch production`.
4. Check `https://pingoapp.me/api/health` returns `{"ok":true,...}` and the site returns 200.

## Rolling back

**Worker.** List the recent versions, then roll back to the known-good one:

```
cd apps/server
npx wrangler deployments list
npx wrangler rollback <version-id>
```

**Pages (web).** List the deployments, then promote the known-good one in the Cloudflare dashboard
(Workers & Pages → pingo-web → Deployments → the earlier deployment → Rollback to this deployment):

```
cd apps/web
npx wrangler pages deployment list --project-name pingo-web
```

**Protocol order (OPS-028).** The web bundle and the Worker must agree on the room protocol. The bundle connects with
`?v=N`, where N is `PROTOCOL_VERSION` in `packages/shared/src/light.ts` (2 at the time of writing). A Worker with a lower
version closes sockets from a newer bundle with code 4426, and players see "outdated" until they reload. So:

1. Find the protocol of the Worker you are rolling back to: `git show <commit>:packages/shared/src/light.ts | grep PROTOCOL_VERSION`.
   The health endpoint also reports `protocol` for the running Worker.
2. If that protocol is lower than the current one, roll back Pages first: promote the web deployment built from the same
   commit. Then roll back the Worker. Pages first means a player who reloads gets a bundle the Worker understands.
3. Check `https://pingoapp.me/api/health` shows the protocol you expect.

Record the protocol number next to each known-good version in `docs/PROGRESS.md`. A rollback to a Worker older than
this change still needs the order above: the server cannot accept protocol 1 and 2 until the build that has that change is
live.

**D1 (database).** Migrations have no automatic undo. Because of the expand-only rule, rolling back the code is enough
after an expand-only migration: the old code still works. For a migration that rebuilds a table (see migration 0012), the
undo is a second, reviewed migration. Before any rebuild, export the database:

```
cd apps/server
npx wrangler d1 export pingo-db --remote --output backup-$(date +%Y%m%d).sql
```

Keep the export out of git (it contains personal data).

## Rehearsal

**Worker rollback rehearsal (OPS-002, 9 Dec 2026, staging only).** Done. Steps, as run:
1. Recorded the active staging version (`wrangler deployments status --env staging`): `3242b633`.
2. Deployed current `main` to `pingo-server-staging` with `--var RELEASE:rehearsal-new` (version `03754dc3`). `/api/health`
   showed `release: rehearsal-new` about 10 seconds after the deploy. Propagation takes that long, so check a few times.
3. Rolled back: `npx wrangler rollback 3242b633-9f13-44d9-9896-3f3feecd7fad --env staging -m "..." -y`. `/api/health` returned
   the old response with no `release` field.
4. Rolled forward: deployed current `main` again with `--var RELEASE:rehearsal-forward` (version `ccd97232`). `/api/health`
   showed `release: rehearsal-forward`.
The database was not touched. This rehearsal covers a Worker-only rollback. A rollback that crosses a migration needs its
own rehearsal, because the migration does not roll back with the Worker.

## Backup and restore (OPS-004)

Two ways back, and they cover different damage:

- **Time Travel (D1, last 7 days on the Free plan).** Restores the whole database to a moment. It undoes a bad migration
  or a bad bulk change, but it also undoes everything written after that moment, so it's for whole-database damage only.
- **Export (a SQL file).** A copy you keep yourself. Use it when Time Travel is too old, or to move data elsewhere.

**Before every migration**, record a bookmark and write it down in `docs/PROGRESS.md`:

```
cd apps/server
npx wrangler d1 time-travel info pingo-db --remote
```

**Restore to a moment** (replaces the live database; check the bookmark first):

```
npx wrangler d1 time-travel restore pingo-db --remote --bookmark <bookmark>
# or: --timestamp 2026-12-03T09:00:00Z
```

**Export** (contains personal data: keep it out of git and in owner-controlled storage):

```
npx wrangler d1 export pingo-db --remote --output backup-$(date +%Y%m%d).sql
```

**Restore from an export** goes to a fresh database, never the live one. Steps:

1. Create an empty database (for example `pingo-db-restore`). Do **not** apply migrations first: the export already holds the schema, and migrations would clash with it.
2. Load the export: `npx wrangler d1 execute pingo-db-restore --remote --file backup-YYYYMMDD.sql`.
3. Check the row counts against the live database (for example `SELECT COUNT(*) FROM users`) before pointing anything at it.
4. Only then switch traffic, which is a deliberate owner decision.

**Rehearsal (OPS-004, 8 Dec 2026, local only).** A seeded local copy with one user and 9 tables was exported, then restored into an empty local database with the same steps. The restore matched: 1 user, 9 tables. Two things to know:
- `wrangler d1 export` writes the file that `d1 execute --file` loads. It was not run here, since the rehearsal ran with `--local` and `--persist-to`, which the export command does not accept. The file used in the rehearsal came from `sqlite3 .dump` with the `BEGIN`, `COMMIT`, `PRAGMA` and `sqlite_sequence` lines removed, because D1 refuses them. The real `wrangler d1 export` file was tested against staging afterwards (see the drill result below).

**Targets.** RPO and RTO are not set yet; the owner sets them (for example RPO 24 hours, RTO 2 hours).

**Drill result (OPS-004, 8 Dec 2026, staging, remote).** Exported `pingo-db-staging` with `wrangler d1 export --remote`
(4 seconds). Loaded it into a new empty database with `d1 execute --file` (28 queries, 3 seconds). A marked test user
written to staging before the export came back with the same id, username and display name. Row counts matched on every
table. The drill database and the marker row were then deleted; staging is unchanged. The export loads with the steps
above, with no migrations.

**Still open.** Scheduled exports are in place (`export.yml`). Run this drill again on a larger database before launch,
and time it then, since the 3-second result is for an almost empty database.

## Staging (OPS-002)

- **Worker:** `pingo-server-staging` at https://pingo-server-staging.osamasamhouri-os00.workers.dev (workers.dev, no custom domain).
- **Database:** `pingo-db-staging`, separate from production. All migrations are applied.
- **Deploy to staging:** `cd apps/server && npx wrangler deploy --env staging`. Migrations for staging: `npx wrangler d1 migrations apply pingo-db-staging --remote --env staging`.
- **Word list:** staging reads `/dictionary.txt` from production (`PUBLIC_ORIGIN`), so the Letters game works there.
- **Web app:** staging serves no web app. Use the API and the health endpoint only.

## Restore drill (done 4 Dec 2026)

Procedure, on staging only:
1. Note a UTC timestamp (T0).
2. Make a test change in the database.
3. Restore to T0: `npx wrangler d1 time-travel restore pingo-db-staging --timestamp <T0>`.
4. Check the test change is gone.

Result: the restore took 3 seconds on the staging database and the test row was removed. This is a small database; time a restore again when production has real data.

## Recovery targets (owner decision, 4 Dec 2026)

- **RPO** (data you can lose): 24 hours. Owner decision (4 Dec 2026).
- **RTO** (time to get back up): 4 hours. Owner decision (4 Dec 2026).
- **Weekly export:** `.github/workflows/export.yml` runs every Sunday at 03:00 UTC and saves the production database as a private artifact that expires after 90 days. The export contains personal data. Only people with write access to the repository can download it (currently the owner only).

## Alerting (OPS-029)

What alerts the owner today:

- **Uptime:** `.github/workflows/uptime.yml` calls `/api/health` once an hour. A failed run emails the repository owner. The health check covers D1 and the Room, so a broken database or Room shows up as a failure.
- **Weekly export:** `.github/workflows/export.yml` fails the run if the export fails, which also emails the owner.
- **Worker errors (trial):** a Cloudflare custom alert, "Workers Real-Time Issues · Anomaly detection monitor", on the Workers Real-Time Issues dataset (Count rows), set to Increase only at 3.5σ, averaged over 5 minutes against a 4-hour baseline. It emails the account owner. It is a trial: the threshold is statistical, not a fixed "above 0", and it has not yet been seen to fire during a real error burst. Its behaviour on a near-zero error count is untested.

What does not alert:

- **Error rate and latency** on the Worker, beyond the trial alert above. Cloudflare's error-rate alerts are not available on the Free plan (checked 12 Dec 2026, from Cloudflare's public docs). The only alert kind we found for Workers errors is the Custom alert above. Errors show in Workers Logs for 7 days.
- **D1 and Durable Objects errors.** The D1 datasets (Analytics, Queries, Storage) and Durable Objects Invocations have no error or failure metric, so no alert can be built on them.
- **Worker CPU limit** (10 ms per request on Free). Errors show only in Workers Logs. See PERF-012.
- **Backups.** The weekly export is not checked for size or age. See OPS-004.
- **Front-end crashes.** The web app has no error reporting.

Owner action still open: confirm in Billing that the Worker error alert needs no paid plan, and watch it for a week. If it stays silent during a real error burst, or fires constantly, change its settings or drop it. If a row has no alert, check Workers Logs by hand after each deploy and at least once a week.
