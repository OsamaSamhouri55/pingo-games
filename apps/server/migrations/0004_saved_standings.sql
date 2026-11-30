-- Rollback (by hand): ALTER TABLE saved_games DROP COLUMN standings_json. Check that D1 supports DROP COLUMN first; loses only the stored standings.
-- Final standings of a saved game (JSON list of { id, name, score }), null for games without scores.
ALTER TABLE saved_games ADD COLUMN standings_json TEXT;
