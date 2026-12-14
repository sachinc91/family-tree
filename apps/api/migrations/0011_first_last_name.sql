-- First and last name are what the admin types. full_name is now worked out from them and the
-- father's (or current husband's) first name, and rewritten after every save and delete
-- (apps/api/src/names.ts), so search, ordering and messages keep reading one column.
ALTER TABLE people ADD COLUMN first_name TEXT NOT NULL DEFAULT '';
ALTER TABLE people ADD COLUMN last_name TEXT NOT NULL DEFAULT '';

-- Existing names: the first word and the last word are kept. Words in between are dropped
-- (Owner, 2026-12-14). A one-word name has no last name until the person is next edited.
UPDATE people SET
  first_name = CASE WHEN instr(trim(full_name), ' ') = 0 THEN trim(full_name)
                    ELSE substr(trim(full_name), 1, instr(trim(full_name), ' ') - 1) END,
  last_name  = CASE WHEN instr(trim(full_name), ' ') = 0 THEN ''
                    ELSE substr(trim(full_name), length(rtrim(trim(full_name), replace(trim(full_name), ' ', ''))) + 1) END;

UPDATE people SET full_name =
  first_name
  || coalesce(' ' || coalesce(
       CASE WHEN people.gender = 'FEMALE' THEN (
         SELECT h.first_name FROM spouse_links s
         JOIN people h ON h.id = CASE WHEN s.person_a = people.id THEN s.person_b ELSE s.person_a END
         WHERE (s.person_a = people.id OR s.person_b = people.id)
           AND s.status = 'CURRENT' AND h.gender = 'MALE' AND h.deleted_at IS NULL
         ORDER BY s.marriage_year DESC, s.marriage_month DESC, s.marriage_day DESC, h.id LIMIT 1) END,
       (SELECT f.first_name FROM people f WHERE f.id = people.father_id AND f.deleted_at IS NULL)), '')
  || coalesce(' ' || nullif(last_name, ''), '');
