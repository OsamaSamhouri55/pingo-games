-- Rollback (by hand): DROP TABLE seen_questions, saved_games, sessions, users (in that order). Destroys accounts and saved games.
-- Accounts (username + password, and Google sign-in), sessions, saved games (per player), and per-player "already seen"
-- records so the question banks never repeat for a player (PLAN 9.1 content ownership and history).
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE,              -- null for Google-only accounts
  display_name TEXT NOT NULL,
  password_hash TEXT,                -- null for Google-only accounts
  password_salt TEXT,
  google_sub TEXT UNIQUE,            -- Google's stable user id
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,       -- we store a hash of the cookie token, never the token itself
  user_id TEXT NOT NULL REFERENCES users(id),
  expires_at INTEGER NOT NULL
);

CREATE TABLE saved_games (
  id TEXT PRIMARY KEY,
  game TEXT NOT NULL,
  room_code TEXT NOT NULL,
  players_json TEXT NOT NULL,        -- [{name, userId|null}]
  winners_json TEXT,
  ended_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE seen_questions (
  user_id TEXT NOT NULL REFERENCES users(id),
  question_id TEXT NOT NULL,
  seen_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (user_id, question_id)
);
