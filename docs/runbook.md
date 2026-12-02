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

**D1 (database).** Migrations have no automatic undo. Because of the expand-only rule, rolling back the code is enough
after an expand-only migration: the old code still works. For a migration that rebuilds a table (see migration 0012), the
undo is a second, reviewed migration. Before any rebuild, export the database:

```
cd apps/server
npx wrangler d1 export pingo-db --remote --output backup-$(date +%Y%m%d).sql
```

Keep the export out of git (it contains personal data).

## Rehearsal

Not yet done. The finding asks for a staging Worker with its own D1 database and a rehearsal within 90 days. Creating
those resources is an owner decision.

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

**Restore from an export** goes to a fresh database, never the live one. Test it against staging first.

**Targets.** RPO and RTO are not set yet; the owner sets them (for example RPO 24 hours, RTO 2 hours).

**Still open.** Scheduled exports need owner-controlled storage and a place to run them (a Cloudflare cron or a GitHub
schedule with a stored credential); that is an owner decision. The restore drill needs a staging database and a recorded
duration, so it waits for the same decision as OPS-002.
