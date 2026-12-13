-- UOW-06: father and mother links (2.1). Each is optional: NULL means unknown (2.5, 3.5).
ALTER TABLE people ADD COLUMN father_id TEXT REFERENCES people (id);
ALTER TABLE people ADD COLUMN mother_id TEXT REFERENCES people (id);
CREATE INDEX people_father_id ON people (father_id);
CREATE INDEX people_mother_id ON people (mother_id);
