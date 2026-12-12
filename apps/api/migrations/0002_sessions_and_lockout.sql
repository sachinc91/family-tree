-- UOW-03: sign-out, the wrong-attempt lock, and ending sessions when the password changes.

-- 9.2.6: one row per wrong sign-in attempt (ISO-8601 UTC, like sessions). The lock is
-- worked out from these rows alone. Attempts refused by a lock aren't stored (9.2.6.2),
-- and a correct sign-in clears the table (9.2.6.1).
CREATE TABLE sign_in_failures (
  attempted_at TEXT NOT NULL
);
CREATE INDEX sign_in_failures_attempted_at ON sign_in_failures (attempted_at);

-- 9.2.8: a SHA-256 of the password hash that was current when the session started.
-- A session counts only while it matches the current hash, so replacing the hash ends
-- every session. Sessions from before this migration have none, so they end too.
ALTER TABLE sessions ADD COLUMN password_fingerprint TEXT;
