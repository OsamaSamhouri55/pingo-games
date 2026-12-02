-- ARCH-011: ended_at defaults to milliseconds, the unit the app writes (ADR 0002). Its old default was seconds
-- (unixepoch()). SQLite cannot change a column default, so saved_games is rebuilt with the same columns and rows.
-- saved_game_players references saved_games, and a parent cannot be dropped while children point at it, so the
-- player links are copied aside, the child table is recreated after the rebuild, and its rows are restored.
-- Rollback (by hand): the same rebuild with DEFAULT (unixepoch()); no ended_at values change in this migration.

CREATE TABLE saved_game_players_bak AS SELECT saved_game_id, seat, name, user_id FROM saved_game_players;
DROP TABLE saved_game_players;

CREATE TABLE saved_games_new (
  id TEXT PRIMARY KEY,
  game TEXT NOT NULL,
  room_code TEXT NOT NULL,
  players_json TEXT NOT NULL,        -- [{name, userId|null}]
  winners_json TEXT,
  ended_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)),
  standings_json TEXT
);
INSERT INTO saved_games_new (id, game, room_code, players_json, winners_json, ended_at, standings_json)
  SELECT id, game, room_code, players_json, winners_json, ended_at, standings_json FROM saved_games;
DROP TABLE saved_games;
ALTER TABLE saved_games_new RENAME TO saved_games;

CREATE TABLE saved_game_players (
  saved_game_id TEXT NOT NULL REFERENCES saved_games(id),
  seat INTEGER NOT NULL,
  name TEXT NOT NULL,
  user_id TEXT REFERENCES users(id),
  PRIMARY KEY (saved_game_id, seat)
);
CREATE INDEX IF NOT EXISTS saved_game_players_by_user ON saved_game_players(user_id);
INSERT INTO saved_game_players (saved_game_id, seat, name, user_id)
  SELECT saved_game_id, seat, name, user_id FROM saved_game_players_bak;
DROP TABLE saved_game_players_bak;
