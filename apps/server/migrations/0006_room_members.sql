-- Rooms a signed-in player has joined, so deleting the account can remove them from those rooms (OPS-008).
CREATE TABLE IF NOT EXISTS room_members (
  user_id TEXT NOT NULL REFERENCES users(id),
  room_code TEXT NOT NULL,
  joined_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (user_id, room_code)
);
CREATE INDEX IF NOT EXISTS room_members_by_room ON room_members(room_code);
