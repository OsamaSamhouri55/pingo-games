# Migrations: how to add one (OPS-005)

- Never edit a migration that has run on production (0001 to the latest). Add a new file with the next number.
- Start each new file with a comment: what it changes, and whether it can be undone.
- Use `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS`, so a re-run is safe.
- Prefer additive changes (new tables, columns, indexes). A drop or a rename needs a backup first (see docs/runbook.md, Time Travel) and a row-count check on production.
- Keep a note for the rollback by hand, as migration 0013 does.
- Check the migration on the staging database before production.

## Reserved tables (OPS-019, ARCH-010, BIZ-014)

Migration 0001 created these tables. No server code reads or writes them as of 8 Dec 2026. They are kept, not dropped (owner decision, 8 Dec 2026), and are reserved for later content and admin features:

- `packs`, `questions`, `lists`, `locations`, `presets`, `custom_games`: game content. Content lives in code today (docs/adr/0001-content-in-code.md).
- `game_history`: superseded by `saved_games` (migration 0002 and later). Finished games are written there.
- `admin_attempts`: reserved for admin screens.
- `features`: the flags table is not read. Feature flags are not switches yet.

Before any of them is dropped, take a backup and check the row counts on production (docs/runbook.md).
