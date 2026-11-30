-- Usernames are case-insensitive (QA-002): "Dina" and "dina" are one account.
-- The existing UNIQUE on username is case-sensitive, so this index adds the case-insensitive rule at the database level.
-- If two accounts differ only by letter case, this migration fails and changes nothing. Merge or rename those accounts first.
CREATE UNIQUE INDEX users_username_nocase ON users (username COLLATE NOCASE);
