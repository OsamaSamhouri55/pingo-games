-- Failed sign-in attempts per key ("u:<username>" or "ip:<address>"), for rate limiting.
CREATE TABLE IF NOT EXISTS login_attempts (
  key TEXT PRIMARY KEY,
  fails INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);
