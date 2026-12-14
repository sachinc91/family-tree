// The labeled relatives on a person's full record (Vision Doc 6.6), worked out on read from
// the stored links: nothing here is stored (2.2–2.4). A relative who is unknown (2.5) or
// deleted (5.4, from UOW-15) isn't listed (6.6.4).
import { and, eq, isNull, ne, or } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/d1";
import { titleCase, type PartialDate } from "@family-tree/shared";
import { people, spouseLinks } from "./db/schema.ts";

type Db = ReturnType<typeof drizzle>;
type PersonRow = typeof people.$inferSelect;

export type Relative = { label: string; id: string; fullName: string };

const dateOf = (year: number | null, month: number | null, day: number | null): PartialDate | null =>
  year === null ? null : { year, month, day };

/**
 * 6.6.5: oldest first, no date last; two dates that can't be told apart (a year-only date and
 * a full date in the same year) are a tie; ties and no-date people go alphabetically.
 */
function byDate(a: { date: PartialDate | null; fullName: string }, b: { date: PartialDate | null; fullName: string }): number {
  const x = a.date;
  const y = b.date;
  if (x && !y) return -1;
  if (!x && y) return 1;
  if (x && y) {
    if (x.year !== y.year) return x.year - y.year;
    if (x.month !== null && x.day !== null && y.month !== null && y.day !== null) {
      if (x.month !== y.month) return x.month - y.month;
      if (x.day !== y.day) return x.day - y.day;
    }
  }
  return a.fullName.localeCompare(b.fullName);
}

const STATUS_WORD = { CURRENT: "current", DIVORCED: "divorced", WIDOWED: "widowed" } as const;

/** Everyone listed on the person's record, in the 6.6.5 order, each with their 6.6.1–6.6.3 label. */
export async function relativesOf(db: Db, person: PersonRow): Promise<Relative[]> {
  const one = async (id: string | null) =>
    id ? (await db.select().from(people).where(and(eq(people.id, id), isNull(people.deletedAt))).limit(1))[0] : undefined;
  const entry = (label: string, row: PersonRow | undefined): Relative[] =>
    row ? [{ label, id: row.id, fullName: titleCase(row.fullName) }] : [];

  const father = await one(person.fatherId);
  const mother = await one(person.motherId);

  // Spouses by marriage date, earliest first (6.6.5); the label follows their own gender (2.6.4).
  const links = await db
    .select()
    .from(spouseLinks)
    .where(or(eq(spouseLinks.personA, person.id), eq(spouseLinks.personB, person.id)));
  const spouses = [];
  for (const link of links) {
    const row = await one(link.personA === person.id ? link.personB : link.personA);
    if (!row) continue;
    spouses.push({
      row,
      status: link.status,
      date: dateOf(link.marriageYear, link.marriageMonth, link.marriageDay),
      fullName: row.fullName,
    });
  }
  spouses.sort(byDate);

  // Siblings share at least one known parent (2.2); children list this person as a parent (2.4).
  const sharesAParent = [
    father ? eq(people.fatherId, father.id) : undefined, // a deleted parent is unknown (5.4)
    mother ? eq(people.motherId, mother.id) : undefined,
  ].filter((w) => w !== undefined);
  const siblingRows = sharesAParent.length === 0 ? [] : await db.select().from(people).where(and(ne(people.id, person.id), isNull(people.deletedAt), or(...sharesAParent)));
  const childRows = await db.select().from(people).where(and(isNull(people.deletedAt), or(eq(people.fatherId, person.id), eq(people.motherId, person.id))));
  const withDate = (row: PersonRow) => ({ row, date: dateOf(row.birthYear, row.birthMonth, row.birthDay), fullName: row.fullName });
  const siblings = siblingRows.map(withDate).sort(byDate);
  const children = childRows.map(withDate).sort(byDate);

  // Paternal grandparents are the father's parents, maternal the mother's (2.3).
  const grandparent = async (parent: PersonRow | undefined, slot: "fatherId" | "motherId") => one(parent ? parent[slot] : null);

  return [
    ...entry("Father", father),
    ...entry("Mother", mother),
    ...spouses.flatMap((s) => entry(`${s.row.gender === "MALE" ? "Husband" : "Wife"} (${STATUS_WORD[s.status]})`, s.row)),
    ...siblings.flatMap((s) => entry(s.row.gender === "MALE" ? "Brother" : "Sister", s.row)),
    ...children.flatMap((c) => entry(c.row.gender === "MALE" ? "Son" : "Daughter", c.row)),
    ...entry("Paternal Grandfather", await grandparent(father, "fatherId")),
    ...entry("Paternal Grandmother", await grandparent(father, "motherId")),
    ...entry("Maternal Grandfather", await grandparent(mother, "fatherId")),
    ...entry("Maternal Grandmother", await grandparent(mother, "motherId")),
  ];
}
