-- Rollback (by hand, forward-only migration): DROP TABLE for each table this file creates. Only after the owner confirms the data is not needed.
-- Milestone 0: schema from PLAN.md section 4 and 9.1 (content + history only; live state is in the Room DO).
CREATE TABLE packs (
  id INTEGER PRIMARY KEY,
  game TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  category TEXT,
  is_starter INTEGER NOT NULL DEFAULT 0,
  owner_id TEXT,
  visibility TEXT NOT NULL DEFAULT 'private',
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE questions (
  id INTEGER PRIMARY KEY,
  pack_id INTEGER NOT NULL REFERENCES packs(id),
  type TEXT NOT NULL CHECK (type IN ('mcq', 'open')),
  text_ar TEXT NOT NULL,
  text_en TEXT,
  answer_ar TEXT NOT NULL,
  answer_en TEXT,
  aliases_json TEXT NOT NULL DEFAULT '[]',
  options_json TEXT,
  difficulty INTEGER NOT NULL CHECK (difficulty BETWEEN 1 AND 5),
  points INTEGER NOT NULL DEFAULT 100
);

CREATE TABLE lists (
  id INTEGER PRIMARY KEY,
  pack_id INTEGER NOT NULL REFERENCES packs(id),
  title_ar TEXT NOT NULL,
  title_en TEXT,
  answers_json TEXT NOT NULL
);

CREATE TABLE locations (
  id INTEGER PRIMARY KEY,
  pack_id INTEGER NOT NULL REFERENCES packs(id),
  name_ar TEXT NOT NULL,
  name_en TEXT,
  roles_json TEXT NOT NULL
);

CREATE TABLE presets (
  id INTEGER PRIMARY KEY,
  game TEXT NOT NULL,
  name TEXT NOT NULL,
  config_json TEXT NOT NULL,
  owner_id TEXT,
  visibility TEXT NOT NULL DEFAULT 'private',
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE custom_games (
  id INTEGER PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT,
  template TEXT NOT NULL,
  definition_json TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  owner_id TEXT,
  visibility TEXT NOT NULL DEFAULT 'private',
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE game_history (
  id INTEGER PRIMARY KEY,
  game TEXT NOT NULL,
  room_code TEXT NOT NULL,
  player_count INTEGER NOT NULL,
  players_json TEXT NOT NULL,
  winners_json TEXT,
  started_at INTEGER NOT NULL,
  ended_at INTEGER
);

CREATE TABLE admin_attempts (
  ip_hash TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER
);

CREATE TABLE features (
  key TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 0
);

-- All online-mode features start off in V1 (PLAN.md 9.1).
INSERT INTO features (key, enabled) VALUES ('onlineMode', 0), ('accounts', 0), ('builderBoardGames', 0);
