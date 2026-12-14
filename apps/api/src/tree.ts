// §11 GET /api/people/{id}/around: a person and one generation around them, for the tree
// (6.1, 6.3). Siblings, children and the rest are worked out on read, never stored (2.2–2.4);
// an unknown parent leaves that side empty, with no placeholder person (2.5).
import { and, asc, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type { Context } from "hono";
import { nodeLine, titleCase, type PartialDate, type SpouseStatus } from "@family-tree/shared";
import { people, spouseLinks } from "./db/schema.ts";
import type { AppEnv } from "./env.ts";
import { todayOf } from "./people.ts";

type PersonRow = typeof people.$inferSelect;

/** §11 PersonSummary: what a node (6.2) and a search result (8.2) show. */
export type PersonSummary = {
  id: string;
  fullName: string;
  /** The form fills a child's last name from their father's. */
  lastName: string;
  gender: string;
  nodeLine: string;
  profilePhotoId: string | null;
  /** Not in the §11 outline: the tree needs it to draw siblings and children oldest first (6.6.5). */
  birthDate: PartialDate | null;
};

/** A person on the tree. "relativeIds" tells it whether expanding them would add anyone (6.3.8). */
export type TreePerson = PersonSummary & { relativeIds: string[] };

export type TreeLink =
  | { kind: "parent"; role: "father" | "mother"; parentId: string; childId: string }
  | { kind: "spouse"; a: string; b: string; status: SpouseStatus };

const dateOf = (year: number | null, month: number | null, day: number | null): PartialDate | null =>
  year === null ? null : { year, month, day };

export function summaryOf(row: PersonRow, today: PartialDate): PersonSummary {
  return {
    id: row.id,
    fullName: titleCase(row.fullName),
    lastName: row.lastName,
    gender: row.gender,
    nodeLine: nodeLine(
      {
        status: row.status,
        birthDate: dateOf(row.birthYear, row.birthMonth, row.birthDay),
        deathDate: dateOf(row.deathYear, row.deathMonth, row.deathDay),
      },
      today,
    ),
    profilePhotoId: row.profilePhotoId ?? null,
    birthDate: dateOf(row.birthYear, row.birthMonth, row.birthDay),
  };
}

type Lineage = { id: string; fatherId: string | null; motherId: string | null };

/**
 * Who expanding each person shows (6.3.1): parents, spouses, siblings and children. Give it
 * every live person: a deleted one is not listed and nobody is related through them (2.5, 5.4).
 */
function relativesAmong(everyone: Lineage[], marriages: { personA: string; personB: string }[]) {
  const byId = new Map(everyone.map((p) => [p.id, p]));
  const children = new Map<string, string[]>();
  const spouses = new Map<string, string[]>();
  const add = (map: Map<string, string[]>, key: string, value: string) => {
    const list = map.get(key);
    if (list) list.push(value);
    else map.set(key, [value]);
  };
  const parentsOf = (p: Lineage) => [p.fatherId, p.motherId].filter((id): id is string => id !== null && byId.has(id));
  for (const p of everyone) for (const parent of parentsOf(p)) add(children, parent, p.id);
  for (const m of marriages) {
    if (!byId.has(m.personA) || !byId.has(m.personB)) continue;
    add(spouses, m.personA, m.personB);
    add(spouses, m.personB, m.personA);
  }
  return (id: string): string[] => {
    // Missing only if they were removed between the two reads.
    const person = byId.get(id);
    if (!person) return [];
    const parents = parentsOf(person);
    const found = new Set([
      ...parents,
      ...parents.flatMap((parent) => children.get(parent)!),
      ...(children.get(id) ?? []),
      ...(spouses.get(id) ?? []),
    ]);
    found.delete(id);
    return [...found];
  };
}

/** "today" from the query string (YYYY-MM-DD, the admin's device date, 2.9.5). */
function todayFromQuery(value: string | undefined): PartialDate {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const sent = match ? { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) } : undefined;
  return todayOf({ today: sent });
}

export async function getAround(c: Context<AppEnv>) {
  const db = drizzle(c.env.DB);
  const id = c.req.param("id")!;
  const today = todayFromQuery(c.req.query("today"));

  const [center] = await db.select().from(people).where(and(eq(people.id, id), isNull(people.deletedAt))).limit(1);
  if (!center) return c.body(null, 404);

  // The whole table: it is small, and D1 caps how many ids one query can be given.
  const marriages = await db.select().from(spouseLinks);
  const spouseIds = marriages.filter((m) => m.personA === id || m.personB === id).map((m) => (m.personA === id ? m.personB : m.personA));
  // A deleted parent counts as unknown (5.4), so nothing is worked out through them (2.5).
  const knownParents = await db
    .select({ id: people.id })
    .from(people)
    .where(and(inArray(people.id, [center.fatherId ?? "", center.motherId ?? ""]), isNull(people.deletedAt)));
  const known = new Set(knownParents.map((p) => p.id));
  const fatherId = center.fatherId && known.has(center.fatherId) ? center.fatherId : null;
  const motherId = center.motherId && known.has(center.motherId) ? center.motherId : null;
  const parentIds = [fatherId, motherId].filter((p): p is string => p !== null);

  // Siblings share at least one known parent (2.2, 2.5); children list this person as a parent (2.4).
  const sharesParent = [
    fatherId ? eq(people.fatherId, fatherId) : undefined,
    motherId ? eq(people.motherId, motherId) : undefined,
  ].filter((w) => w !== undefined);
  const directIds = [...parentIds, ...spouseIds];
  const related = or(
    directIds.length > 0 ? inArray(people.id, directIds) : undefined,
    eq(people.fatherId, id),
    eq(people.motherId, id),
    ...sharesParent,
  );
  const rows = [center, ...(await db.select().from(people).where(and(ne(people.id, id), isNull(people.deletedAt), related)))];

  // 6.3.6: everyone on screen has their husband or wife beside them, without being expanded.
  // Only the spouse: the spouse's own relatives appear when the spouse is expanded.
  const onScreen = new Set(rows.map((r) => r.id));
  for (;;) {
    const missing = marriages.flatMap((m) =>
      onScreen.has(m.personA) === onScreen.has(m.personB) ? [] : [onScreen.has(m.personA) ? m.personB : m.personA],
    );
    if (missing.length === 0) break;
    const found = await db
      .select()
      .from(people)
      .where(and(inArray(people.id, missing.slice(0, 90)), isNull(people.deletedAt)));
    rows.push(...found);
    for (const r of found) onScreen.add(r.id);
    // A deleted spouse is not found, and must not be asked for again.
    for (const gone of missing.slice(0, 90)) if (!onScreen.has(gone)) onScreen.add(gone);
  }

  // Every relationship among the people on screen is drawn (6.3.3 joins them in UOW-11).
  const shown = new Set(rows.map((r) => r.id));
  const links: TreeLink[] = [];
  for (const row of rows) {
    if (row.fatherId && shown.has(row.fatherId)) links.push({ kind: "parent", role: "father", parentId: row.fatherId, childId: row.id });
    if (row.motherId && shown.has(row.motherId)) links.push({ kind: "parent", role: "mother", parentId: row.motherId, childId: row.id });
  }
  for (const m of marriages) {
    if (shown.has(m.personA) && shown.has(m.personB)) links.push({ kind: "spouse", a: m.personA, b: m.personB, status: m.status });
  }

  const everyone = await db
    .select({ id: people.id, fatherId: people.fatherId, motherId: people.motherId })
    .from(people)
    .where(isNull(people.deletedAt));
  const relatives = relativesAmong(everyone, marriages);
  return c.json({ people: rows.map((r): TreePerson => ({ ...summaryOf(r, today), relativeIds: relatives(r.id) })), links });
}

/**
 * GET /api/people/{id}/family: everyone joined to this person by any chain of parent, child
 * or spouse links, for "Expand all". Whole tables are read and walked here, because D1 caps
 * the number of values one query can be given.
 */
export async function getFamily(c: Context<AppEnv>) {
  const db = drizzle(c.env.DB);
  const id = c.req.param("id")!;
  const today = todayFromQuery(c.req.query("today"));

  const rows = await db.select().from(people).where(isNull(people.deletedAt));
  const byId = new Map(rows.map((r) => [r.id, r]));
  if (!byId.has(id)) return c.body(null, 404);
  const marriages = await db.select().from(spouseLinks);

  // A deleted person is not in byId, so nothing is joined through them (2.5, 5.4).
  const next = new Map<string, string[]>();
  const join = (a: string, b: string) => {
    if (!byId.has(a) || !byId.has(b)) return;
    next.set(a, [...(next.get(a) ?? []), b]);
    next.set(b, [...(next.get(b) ?? []), a]);
  };
  for (const r of rows) {
    if (r.fatherId) join(r.id, r.fatherId);
    if (r.motherId) join(r.id, r.motherId);
  }
  for (const m of marriages) join(m.personA, m.personB);

  // A Set visits what is added to it while it is being walked.
  const found = new Set([id]);
  for (const one of found) for (const other of next.get(one) ?? []) found.add(other);

  const family = [...found].map((f) => byId.get(f)!);
  const links: TreeLink[] = [];
  for (const row of family) {
    if (row.fatherId && found.has(row.fatherId)) links.push({ kind: "parent", role: "father", parentId: row.fatherId, childId: row.id });
    if (row.motherId && found.has(row.motherId)) links.push({ kind: "parent", role: "mother", parentId: row.motherId, childId: row.id });
  }
  for (const m of marriages) {
    if (found.has(m.personA) && found.has(m.personB)) links.push({ kind: "spouse", a: m.personA, b: m.personB, status: m.status });
  }
  const relatives = relativesAmong(rows, marriages);
  return c.json({ people: family.map((r): TreePerson => ({ ...summaryOf(r, today), relativeIds: relatives(r.id) })), links });
}

/**
 * GET /api/people?search= (8.2): any part of the full name, ignoring case and outer spaces,
 * A–Z by full name. Each result is a PersonSummary: name, the 6.2 line and the photo.
 * Deleted people are never returned (5.3, from UOW-15).
 */
export async function searchPeople(c: Context<AppEnv>) {
  const text = (c.req.query("search") ?? "").trim().toLowerCase();
  if (text === "") return c.json([]);
  const today = todayFromQuery(c.req.query("today"));
  const rows = await drizzle(c.env.DB)
    .select()
    .from(people)
    // "Arun Mehta" must still find "Arun Ravi Mehta", so first + last is searched too.
    .where(
      and(
        isNull(people.deletedAt),
        sql`(instr(lower(${people.fullName}), ${text}) > 0 OR instr(lower(${people.firstName} || ' ' || ${people.lastName}), ${text}) > 0)`,
      ),
    )
    .orderBy(asc(sql`lower(${people.fullName})`), asc(people.fullName));
  return c.json(rows.map((r) => summaryOf(r, today)));
}
