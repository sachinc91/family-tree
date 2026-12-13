-- UOW-07: spouse links (2.6). One shared row per couple (2.6.2, 2.6.3), stored with the
-- two ids in sorted order so the same pair can't be stored twice. No self links (2.7.5).
CREATE TABLE spouse_links (
  person_a       TEXT NOT NULL REFERENCES people (id),
  person_b       TEXT NOT NULL REFERENCES people (id),
  status         TEXT NOT NULL CHECK (status IN ('CURRENT', 'DIVORCED', 'WIDOWED')),
  marriage_year  INTEGER,
  marriage_month INTEGER,
  marriage_day   INTEGER,
  PRIMARY KEY (person_a, person_b),
  CHECK (person_a < person_b)
);
CREATE INDEX spouse_links_person_b ON spouse_links (person_b);
