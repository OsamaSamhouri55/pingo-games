-- The daily cleanup deletes sessions by expiry (OPS-009). Without this index it scans the whole sessions table.
-- Additive only: no existing rows or tables change.
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
