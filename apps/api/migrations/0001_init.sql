-- UOW-01: the tables sign-in needs. Later units add columns and tables in new migrations.

-- 9.2.2: the owner sets the username and password hash here directly (never the password itself, 9.2.4).
CREATE TABLE admin (
  username      TEXT NOT NULL,
  password_hash TEXT NOT NULL
);

CREATE TABLE people (
  id         TEXT PRIMARY KEY,
  full_name  TEXT NOT NULL,
  gender     TEXT NOT NULL CHECK (gender IN ('MALE', 'FEMALE')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Only a SHA-256 of each session token is stored, so a database copy can't be used to sign in.
CREATE TABLE sessions (
  id_hash    TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
