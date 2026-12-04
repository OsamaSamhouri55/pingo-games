-- OPS-018: failed sign-in counters are in the LIMITER Durable Object now (login-limiter.ts). Nothing reads or writes this
-- table, so it is dropped. Rollback (by hand): CREATE TABLE login_attempts (key TEXT PRIMARY KEY, fails INTEGER NOT NULL,
-- window_start INTEGER NOT NULL). The counters themselves are not kept in D1 and would not come back.
DROP TABLE IF EXISTS login_attempts;
