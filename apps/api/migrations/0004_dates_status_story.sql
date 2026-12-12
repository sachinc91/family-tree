-- UOW-05: dates (1.4), status (1.6) and story (1.8). A date is stored as year, month and
-- day columns: all NULL for unknown, only the year for a year-only date.
ALTER TABLE people ADD COLUMN birth_year INTEGER;
ALTER TABLE people ADD COLUMN birth_month INTEGER;
ALTER TABLE people ADD COLUMN birth_day INTEGER;
ALTER TABLE people ADD COLUMN status TEXT NOT NULL DEFAULT 'ALIVE' CHECK (status IN ('ALIVE', 'DECEASED'));
ALTER TABLE people ADD COLUMN death_year INTEGER;
ALTER TABLE people ADD COLUMN death_month INTEGER;
ALTER TABLE people ADD COLUMN death_day INTEGER;
ALTER TABLE people ADD COLUMN story TEXT;
