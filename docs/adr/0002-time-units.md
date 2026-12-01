# ADR 0002: time units in the database

Status: accepted (1 Dec 2026). Records the convention the code follows (ARCH-011).

## Decision
- Time is stored as an integer count of **seconds** in unixepoch columns, or **milliseconds** where the column says so.
  Each table's unit is fixed by how the code writes it, and it is listed below.
- New time columns say their unit in the name (`*_ms`, `*_s`). No new column is named without a unit.
- Every write passes the time explicitly. Column defaults are not relied on.

## Current columns
| Table.column | Unit | Written by | Read by |
|---|---|---|---|
| saved_games.ended_at | ms (Date.now()) | room.ts maybeFinish | accounts.ts history; web shows it as a date |
| sessions.expires_at | s | accounts.ts startSession | accounts.ts currentUser |
| login_attempts.window_start | ms | accounts.ts recordFailure | accounts.ts reserveAttempt |
| users.created_at | s (default) | (default only; not read) | - |

## Known gap
`saved_games.ended_at` has the default `unixepoch()` (seconds), and the code writes milliseconds. Nothing inserts without the
column, so no row is wrong today. Fixing the default needs a rebuild of saved_games, which has foreign keys from
saved_game_players and seen history, so it is left as a decision for the owner. Renaming columns to carry the unit would also
rewrite the queries above; it is not done.

## Revisit when
A row is written without an explicit time, or a new feature needs a second time unit in the same table.
