# Migrations: how to add one (OPS-005)

- Never edit a migration that has run on production (0001 to the latest). Add a new file with the next number.
- Start each new file with a comment: what it changes, and whether it can be undone.
- Use `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS`, so a re-run is safe.
- Prefer additive changes (new tables, columns, indexes). A drop or a rename needs a backup first (see docs/runbook.md, Time Travel) and a row-count check on production.
- Keep a note for the rollback by hand, as migration 0013 does.
- Check the migration on the staging database before production.

## Dropped tables (OPS-019, ARCH-010, BIZ-014)

Migration 0001 created these tables. No server code read or wrote them. Migration 0009 drops them. It has been applied to the remote database: on 16 Dec 2026 none of the nine tables existed there. The owner's 8 Dec decision to keep them no longer holds, because they are gone.

- `packs`, `questions`, `lists`, `locations`, `presets`, `custom_games`: game content. Content lives in code (docs/adr/0001-content-in-code.md).
- `game_history`: superseded by `saved_games` (migration 0002 and later).
- `admin_attempts`: never used. Admin limits are in the login limiter.
- `features`: never read. Feature flags are not switches yet.

To bring any of them back, write a new migration that creates the table again. Take a backup first (docs/runbook.md).
