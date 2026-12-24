-- SEC-014: each account stores the PBKDF2 iteration count its password hash used, so the count can rise later without
-- breaking sign-in. Accounts that exist now were hashed at 50,000 iterations, which is the default here.
-- Rollback (by hand): ALTER TABLE users DROP COLUMN password_iterations; (every hash is then read at 50,000).

ALTER TABLE users ADD COLUMN password_iterations INTEGER NOT NULL DEFAULT 50000;
