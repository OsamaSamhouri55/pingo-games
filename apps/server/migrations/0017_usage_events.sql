-- Usage events for the product numbers (join success, games started and finished). Counts and reasons only.
-- player_hash is an HMAC of the seat id with the USAGE_SALT secret; it is NULL when no salt is set.
-- Rows are kept without automatic deletion (owner decision, 25 Dec 2026).
CREATE TABLE usage_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event TEXT NOT NULL,
  at INTEGER NOT NULL DEFAULT (unixepoch()),
  room_code TEXT,
  room_size INTEGER,
  player_hash TEXT,
  detail TEXT
);

CREATE INDEX usage_events_event_at ON usage_events (event, at);
