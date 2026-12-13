-- Photos (Vision Doc 1.7). The file itself lives in R2; this row records what was stored.
CREATE TABLE photos (
  id TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES people(id),
  object_key TEXT NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  bytes INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX photos_person ON photos (person_id, created_at);
