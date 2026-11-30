-- PERF-011: sessions were only ever looked up by token. Index user_id (account delete) and expires_at (cleanup).
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
