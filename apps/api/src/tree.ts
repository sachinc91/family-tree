// §11 GET /api/people/{id}/around: a person and one generation around them, for the tree
// (6.1, 6.3). Siblings, children and the rest are worked out on read, never stored (2.2–2.4);
// an unknown parent leaves that side empty, with no placeholder person (2.5).
import { and, eq, inArray, ne, or } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type { Context } from "hono";
import { nodeLine, type PartialDate, type SpouseStatus } from "@family-tree/shared";
import { people, spouseLinks } from "./db/schema.ts";
import type { AppEnv } from "./env.ts";
import { todayOf } from "./people.ts";

type PersonRow = typeof people.$inferSelect;

/** §11 PersonSummary. Photos arrive with UOW-17/18, so profilePhotoId is always null for now. */
export type PersonSummary = {
  id: string;
  fullName: string;
  gender: string;
  nodeLine: string;
  profilePhotoId: string | null;
  /** Not in the §11 outline: the tree needs it to draw siblings and children oldest first (6.6.5). */
  birthDate: PartialDate | null;
};

export type TreeLink =
  | { kind: "parent"; role: "father" | "mother"; parentId: string; childId: string }
  | { kind: "spouse"; a: string; b: string; status: SpouseStatus };

const dateOf = (year: number | null, month: number | null, day: number | null): PartialDate | null =>
  year === null ? null : { year, month, day };

export function summaryOf(row: PersonRow, today: PartialDate): PersonSummary {
  return {
    id: row.id,
    fullName: row.fullName,
    gender: row.gender,
    nodeLine: nodeLine(
      {
        status: row.status,
        birthDate: dateOf(row.birthYear, row.birthMonth, row.birthDay),
        deathDate: dateOf(row.deathYear, row.deathMonth, row.deathDay),
      },
      today,
    ),
    profilePhotoId: null,
    birthDate: dateOf(row.birthYear, row.birthMonth, row.birthDay),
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

  const [center] = await db.select().from(people).where(eq(people.id, id)).limit(1);
  if (!center) return c.body(null, 404);

  const couples = await db
    .select()
    .from(spouseLinks)
    .where(or(eq(spouseLinks.personA, id), eq(spouseLinks.personB, id)));
  const spouseIds = couples.map((l) => (l.personA === id ? l.personB : l.personA));
  const parentIds = [center.fatherId, center.motherId].filter((p): p is string => p !== null);

  // Siblings share at least one known parent (2.2, 2.5); children list this person as a parent (2.4).
  const sharesParent = [
    center.fatherId ? eq(people.fatherId, center.fatherId) : undefined,
    center.motherId ? eq(people.motherId, center.motherId) : undefined,
  ].filter((w) => w !== undefined);
  const directIds = [...parentIds, ...spouseIds];
  const related = or(
    directIds.length > 0 ? inArray(people.id, directIds) : undefined,
    eq(people.fatherId, id),
    eq(people.motherId, id),
    ...sharesParent,
  );
  const rows = [center, ...(await db.select().from(people).where(and(ne(people.id, id), related)))];

  // Every relationship among the people on screen is drawn (6.3.3 joins them in UOW-11).
  const onScreen = new Set(rows.map((r) => r.id));
  const links: TreeLink[] = [];
  for (const row of rows) {
    if (row.fatherId && onScreen.has(row.fatherId)) links.push({ kind: "parent", role: "father", parentId: row.fatherId, childId: row.id });
    if (row.motherId && onScreen.has(row.motherId)) links.push({ kind: "parent", role: "mother", parentId: row.motherId, childId: row.id });
  }
  const ids = [...onScreen];
  const marriages = await db
    .select()
    .from(spouseLinks)
    .where(and(inArray(spouseLinks.personA, ids), inArray(spouseLinks.personB, ids)));
  for (const m of marriages) links.push({ kind: "spouse", a: m.personA, b: m.personB, status: m.status });

  return c.json({ people: rows.map((r) => summaryOf(r, today)), links });
}
