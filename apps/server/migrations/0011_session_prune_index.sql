-- Account deletion and the session prune look sessions up by user (ARCH-013). Without this index they scan the table.
CREATE INDEX IF NOT EXISTS sessions_by_user ON sessions(user_id);
