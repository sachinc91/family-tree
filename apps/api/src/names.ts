// The full name: first name, middle name, last name. The middle name is never typed. It is
// the current husband's first name for a married woman, otherwise the father's first name,
// and is left out when there is neither (Owner, 2026-12-14).
//
// people.full_name stores the result, so search, ordering and messages read one column. It is
// rewritten in the same batch as every save and delete, because one change can rename others:
// a father's first name is in each child's name.
import { sql, type SQL } from "drizzle-orm";

/** A name from its parts; empty or missing parts are left out. */
export function composeName(first: string, middle: string | null, last: string): string {
  return [first, middle, last].filter(Boolean).join(" ");
}

/** The same rule as SQL, over every row; only names that changed are written. */
export function refreshNames(): SQL {
  const name = sql.raw(`
    first_name
    || coalesce(' ' || coalesce(
         CASE WHEN people.gender = 'FEMALE' THEN (
           SELECT h.first_name FROM spouse_links s
           JOIN people h ON h.id = CASE WHEN s.person_a = people.id THEN s.person_b ELSE s.person_a END
           WHERE (s.person_a = people.id OR s.person_b = people.id)
             AND s.status = 'CURRENT' AND h.gender = 'MALE' AND h.deleted_at IS NULL
           ORDER BY s.marriage_year DESC, s.marriage_month DESC, s.marriage_day DESC, h.id LIMIT 1) END,
         (SELECT f.first_name FROM people f WHERE f.id = people.father_id AND f.deleted_at IS NULL)), '')
    || coalesce(' ' || nullif(last_name, ''), '')`);
  // A row without a first name has nothing to be built from, so it is left as it is.
  return sql`UPDATE people SET full_name = ${name} WHERE first_name <> '' AND full_name IS NOT (${name})`;
}
