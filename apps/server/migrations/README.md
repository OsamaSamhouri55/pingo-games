# Migrations: how to add one (OPS-005)

- Never edit a migration that has run on production (0001 to the latest). Add a new file with the next number.
- Start each new file with a comment: what it changes, and whether it can be undone.
- Use `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS`, so a re-run is safe.
- Prefer additive changes (new tables, columns, indexes). A drop or a rename needs a backup first (see docs/runbook.md, Time Travel) and a row-count check on production.
- Keep a note for the rollback by hand, as migration 0013 does.
- Check the migration on the staging database before production.
