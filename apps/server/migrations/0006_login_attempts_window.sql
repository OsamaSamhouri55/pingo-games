-- PERF-010: the prune in recordFailure deletes windows older than WINDOW_MS; index the column it filters on.
CREATE INDEX IF NOT EXISTS login_attempts_window ON login_attempts(window_start);
