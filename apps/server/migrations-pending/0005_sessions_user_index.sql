-- Rollback (by hand): DROP INDEX sessions_user_id. Index only; no data change.
-- PENDING: not applied. Move this file to migrations/ only after the owner approves applying it to the shared D1 (OPS-009).
-- Speeds up deleting a user's sessions and the session-to-user lookups by user.
CREATE INDEX IF NOT EXISTS sessions_user_id ON sessions(user_id);
