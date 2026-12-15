-- ARCH-036: seen_questions is a legacy table with no writer (it was empty on remote D1 on 16 Dec 2026). Its foreign key to
-- users blocked account deletion for any user with a row in it, so the table is rebuilt without the key. Its rows are kept.
-- Rollback (by hand): recreate the table with user_id REFERENCES users(id) and copy the rows back.

CREATE TABLE seen_questions_new (
  user_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  seen_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (user_id, question_id)
);
INSERT INTO seen_questions_new (user_id, question_id, seen_at)
  SELECT user_id, question_id, seen_at FROM seen_questions;
DROP TABLE seen_questions;
ALTER TABLE seen_questions_new RENAME TO seen_questions;
