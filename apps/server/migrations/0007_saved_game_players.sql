-- Who played each saved game, one row per seat (ARCH-006). Until now the players were only in saved_games.players_json,
-- and "my games" and account deletion searched that JSON with LIKE.
-- user_id is kept only while that user exists (NULL once a player deletes their account or never signed in).
CREATE TABLE IF NOT EXISTS saved_game_players (
  saved_game_id TEXT NOT NULL REFERENCES saved_games(id),
  seat INTEGER NOT NULL,
  name TEXT NOT NULL,
  user_id TEXT REFERENCES users(id),
  PRIMARY KEY (saved_game_id, seat)
);
CREATE INDEX IF NOT EXISTS saved_game_players_by_user ON saved_game_players(user_id);

-- Backfill from players_json. Idempotent (INSERT OR IGNORE), so it can be re-run after deploy for games saved in between.
-- Rows whose players_json is not valid JSON are skipped.
INSERT OR IGNORE INTO saved_game_players (saved_game_id, seat, name, user_id)
SELECT sg.id,
       CAST(j.key AS INTEGER),
       COALESCE(json_extract(j.value, '$.name'), ''),
       (SELECT u.id FROM users u WHERE u.id = json_extract(j.value, '$.userId'))
FROM saved_games sg, json_each(sg.players_json) j
WHERE json_valid(sg.players_json);
