-- UOW-04: the person fields covered so far (Vision Doc 1.1–1.5). Each new column allows
-- NULL (empty) so existing rows and minimal inserts keep working.
ALTER TABLE people ADD COLUMN contact_number TEXT;
ALTER TABLE people ADD COLUMN alternate_contact_number TEXT;
ALTER TABLE people ADD COLUMN home_address TEXT;
ALTER TABLE people ADD COLUMN map_link TEXT;
-- §11: every saved Person carries a version; UOW-09 uses it to spot concurrent edits (4.2).
ALTER TABLE people ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
