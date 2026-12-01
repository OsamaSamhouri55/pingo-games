-- Seen history per player and game (ARCH-008). Until now each seen key was a row (one per question, per player):
-- a finished Seen Jeem game wrote about 41 rows per logged-in player, and every game start read all of them.
-- Now each player has one row per game, holding the set of keys they have seen. A set is bounded by the bank size,
-- so the row cannot grow past it.
CREATE TABLE IF NOT EXISTS seen_games (
  user_id TEXT NOT NULL REFERENCES users(id),
  game TEXT NOT NULL,
  keys_json TEXT NOT NULL,
  PRIMARY KEY (user_id, game)
);

-- Backfill: the old table has no game column, so each player's old history goes into one row under 'legacy'.
-- Idempotent (INSERT OR IGNORE).
INSERT OR IGNORE INTO seen_games (user_id, game, keys_json)
SELECT user_id, 'legacy', json_group_array(question_id) FROM seen_questions GROUP BY user_id;
