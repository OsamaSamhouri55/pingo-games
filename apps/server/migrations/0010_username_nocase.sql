-- Usernames are unique without regard to letter case (ARCH-012). Registration trims the name; sign-in compares it
-- case-insensitively (COLLATE NOCASE), so "Osama01", "osama01" and " OSAMA01 " are one account.
-- The index fails to create if two existing accounts differ only by case; the remote had one account when this was written.
CREATE UNIQUE INDEX IF NOT EXISTS users_username_nocase ON users(username COLLATE NOCASE);
