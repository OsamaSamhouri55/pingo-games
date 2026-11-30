-- PERF-005: history was a LIKE scan of every saved game for every player. Link players to saved games in a table
-- with an index on (user_id, ended_at), and backfill it from players_json. players_json stays for display.
CREATE TABLE IF NOT EXISTS saved_game_players (
  user_id TEXT NOT NULL,
  game_id TEXT NOT NULL,
  ended_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, game_id)
);
CREATE INDEX IF NOT EXISTS saved_game_players_history ON saved_game_players (user_id, ended_at DESC);

INSERT OR IGNORE INTO saved_game_players (user_id, game_id, ended_at)
SELECT json_extract(p.value, '$.userId'), s.id, s.ended_at
FROM saved_games s, json_each(s.players_json) p
WHERE json_extract(p.value, '$.userId') IS NOT NULL
  AND json_extract(p.value, '$.userId') IN (SELECT id FROM users);
