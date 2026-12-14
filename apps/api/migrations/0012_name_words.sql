-- How each word of a name is written in Marathi: guessed once, and corrected once for everyone.
CREATE TABLE name_words (
  english    TEXT PRIMARY KEY, -- one word, in lower case
  marathi    TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
