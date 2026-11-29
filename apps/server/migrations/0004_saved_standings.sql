-- Final standings of a saved game (JSON list of { id, name, score }), null for games without scores.
ALTER TABLE saved_games ADD COLUMN standings_json TEXT;
