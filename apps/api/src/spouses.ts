// Spouse links (Vision Doc 2.6–2.6.4, 2.7.3, 2.7.5, 2.7.6, 2.9.2, 2.9.3, 2.9.4.3, 2.9.4.4, 3.5).
// A save sends the person's full spouse list (§11 PersonInput.spouses): links in the list are
// added or updated, and links left out are removed (3.5). Each link is shared by the couple.
import { and, eq, isNull, or } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/d1";
import {
  checkPersonFields,
  dateMessage,
  isFuture,
  outsideLifetime,
  PERSON_MESSAGES,
  readDate,
  titleCase,
  SPOUSE_STATUSES,
  type FieldError,
  type Gender,
  type PartialDate,
  type PersonFields,
  type SpouseStatus,
} from "@family-tree/shared";
import { people, spouseLinks } from "./db/schema.ts";
import { composeName } from "./names.ts";

type Db = ReturnType<typeof drizzle>;
type PersonRow = typeof people.$inferSelect;

/** A spouse as the rules see them: an existing person, or one to create with this save (1.11.2). */
export type Partner = {
  id: string;
  fullName: string;
  gender: Gender;
  birthDate: PartialDate | null;
  deathDate: PartialDate | null;
  fatherId: string | null;
  motherId: string | null;
  create?: PersonFields;
};

export type SpouseChoice = { partner: Partner; status: SpouseStatus; marriageDate: PartialDate | null };

const dateOf = (y: number | null, m: number | null, d: number | null): PartialDate | null =>
  y === null ? null : { year: y, month: m, day: d };

function partnerOf(row: PersonRow): Partner {
  return {
    id: row.id,
    fullName: titleCase(row.fullName),
    gender: row.gender,
    birthDate: dateOf(row.birthYear, row.birthMonth, row.birthDay),
    deathDate: dateOf(row.deathYear, row.deathMonth, row.deathDay),
    fatherId: row.fatherId,
    motherId: row.motherId,
  };
}

const pair = (x: string, y: string) => (x < y ? { personA: x, personB: y } : { personA: y, personB: x });

/** Reads §11 PersonInput.spouses: each `{person: {id} or {new}, status, marriageDate}`. */
export async function readSpouses(db: Db, input: Record<string, unknown>): Promise<{ spouses: SpouseChoice[]; errors: FieldError[] }> {
  const errors: FieldError[] = [];
  const spouses: SpouseChoice[] = [];
  const list = Array.isArray(input.spouses) ? input.spouses : [];
  for (const [index, item] of list.entries()) {
    const field = `spouses.${index}`;
    const entry = (item ?? {}) as Record<string, unknown>;
    const who = (entry.person ?? {}) as Record<string, unknown>;

    let partner: Partner | undefined;
    if (who.new && typeof who.new === "object") {
      const checked = checkPersonFields(who.new as Record<string, unknown>);
      if (!checked.ok) {
        for (const e of checked.errors) errors.push({ field, message: e.message });
      } else {
        const { firstName, lastName, gender, birthDate } = checked.value;
        partner = { id: crypto.randomUUID(), fullName: titleCase(composeName(firstName, null, lastName)), gender, birthDate, deathDate: null, fatherId: null, motherId: null, create: checked.value };
      }
    } else if (typeof who.id === "string") {
      const [row] = await db.select().from(people).where(and(eq(people.id, who.id), isNull(people.deletedAt))).limit(1);
      if (row) partner = partnerOf(row);
      else errors.push({ field, message: PERSON_MESSAGES.personGone });
    } else {
      errors.push({ field, message: PERSON_MESSAGES.personGone });
    }

    const status = SPOUSE_STATUSES.find((s) => s === entry.status);
    if (!status) errors.push({ field, message: PERSON_MESSAGES.spouseStatusMissing });
    const marriageDate = readDate(entry.marriageDate);
    if (marriageDate === undefined) errors.push({ field, message: dateMessage("Marriage date") });

    if (partner && status && marriageDate !== undefined) spouses.push({ partner, status, marriageDate });
  }
  return { spouses, errors };
}

/** What the rules need to know about the person being saved. */
export type Self = {
  id: string | null;
  fullName: string;
  birthDate: PartialDate | null;
  deathDate: PartialDate | null;
  fatherId: string | null;
  motherId: string | null;
  father: { id: string; fullName: string } | null;
  mother: { id: string; fullName: string } | null;
};

/** The person's links as stored before this save, so a rule can tell what this save changes. */
async function storedLinks(db: Db, id: string | null) {
  if (!id) return { fatherId: null, motherId: null, spouseIds: new Set<string>() };
  const [row] = await db.select().from(people).where(eq(people.id, id)).limit(1);
  const links = await db.select().from(spouseLinks).where(or(eq(spouseLinks.personA, id), eq(spouseLinks.personB, id)));
  return {
    fatherId: row?.fatherId ?? null,
    motherId: row?.motherId ?? null,
    spouseIds: new Set(links.map((l) => (l.personA === id ? l.personB : l.personA))),
  };
}

/** Every spouse rule for one save; all broken rules come back together (2.10). */
export async function spouseErrors(db: Db, self: Self, spouses: SpouseChoice[], today: PartialDate): Promise<FieldError[]> {
  const errors: FieldError[] = [];
  const before = await storedLinks(db, self.id);
  const seen = new Set<string>();

  for (const [index, { partner, marriageDate }] of spouses.entries()) {
    const field = `spouses.${index}`;
    const isNewLink = !before.spouseIds.has(partner.id);

    // 2.7.5: not their own spouse.
    if (self.id !== null && partner.id === self.id) {
      errors.push({ field, message: PERSON_MESSAGES.ownSpouse(self.fullName) });
      continue;
    }
    // 2.6.3, 2.7.6: one link per couple.
    if (seen.has(partner.id)) {
      errors.push({ field, message: PERSON_MESSAGES.alreadySpouse(self.fullName, partner.fullName) });
      continue;
    }
    seen.add(partner.id);

    // 2.7.3: not their own parent, child or sibling. When the person is also being made this
    // spouse's father or mother in the same save, the parent-side message (below) says so.
    const isParent = partner.id === self.fatherId || partner.id === self.motherId;
    const isChild = self.id !== null && (partner.fatherId === self.id || partner.motherId === self.id);
    const isSibling =
      (partner.fatherId !== null && partner.fatherId === self.fatherId) ||
      (partner.motherId !== null && partner.motherId === self.motherId);
    const parentIsNew = (partner.id === self.fatherId && before.fatherId !== partner.id) || (partner.id === self.motherId && before.motherId !== partner.id);
    if (isParent && (isNewLink || !parentIsNew)) errors.push({ field, message: PERSON_MESSAGES.spouseOfOwn(self.fullName, "parent") });
    else if (isChild) errors.push({ field, message: PERSON_MESSAGES.spouseOfOwn(self.fullName, "child") });
    else if (isSibling) errors.push({ field, message: PERSON_MESSAGES.spouseOfOwn(self.fullName, "sibling") });

    // 2.9.3: not in the future (by the admin's device date, 2.9.5).
    if (isFuture(marriageDate, today)) errors.push({ field, message: PERSON_MESSAGES.futureDate("Marriage") });
    // 2.9.2, 2.9.4.3, 2.9.4.4: within both spouses' lifetimes.
    if (
      outsideLifetime(marriageDate, self.birthDate, self.deathDate) ||
      outsideLifetime(marriageDate, partner.birthDate, partner.deathDate)
    ) {
      errors.push({ field, message: PERSON_MESSAGES.marriageWithinLifetimes });
    }
  }

  // 2.7.3, parent side: a newly set father or mother who is (or is being made) a spouse.
  for (const role of ["father", "mother"] as const) {
    const parent = self[role];
    if (!parent) continue;
    const wasParent = (role === "father" ? before.fatherId : before.motherId) === parent.id;
    const isSpouse = spouses.some((s) => s.partner.id === parent.id);
    const spouseIsNew = !before.spouseIds.has(parent.id);
    if (isSpouse && !wasParent && !spouseIsNew) {
      errors.push({ field: role, message: PERSON_MESSAGES.spouseAlsoParent(parent.fullName, self.fullName, role) });
    }
  }
  return errors;
}

/**
 * The statements that make the stored links match the list (3.5): new spouses are created,
 * the person's old links are dropped, and the list is written back. Run after the person
 * exists, in the same batch.
 */
export function spouseStatements(db: Db, personId: string, spouses: SpouseChoice[], now: string) {
  const creates = spouses
    .filter((s) => s.partner.create)
    .map(({ partner }) => {
      const { birthDate, deathDate: _d, ...fields } = partner.create!;
      return db.insert(people).values({
        id: partner.id,
        ...fields,
        fullName: composeName(fields.firstName, null, fields.lastName), // stored as typed
        birthYear: birthDate?.year ?? null,
        birthMonth: birthDate?.month ?? null,
        birthDay: birthDate?.day ?? null,
        createdAt: now,
        updatedAt: now,
      });
    });
  const removeOld = db
    .delete(spouseLinks)
    .where(or(eq(spouseLinks.personA, personId), eq(spouseLinks.personB, personId)));
  const writes = spouses.map(({ partner, status, marriageDate }) =>
    db.insert(spouseLinks).values({
      ...pair(personId, partner.id),
      status,
      marriageYear: marriageDate?.year ?? null,
      marriageMonth: marriageDate?.month ?? null,
      marriageDay: marriageDate?.day ?? null,
    }),
  );
  return { creates, links: [removeOld, ...writes] };
}

/** §11 Person.spouses: every link of this person, with the other person, A–Z. */
export async function spousesOf(db: Db, personId: string) {
  const links = await db
    .select()
    .from(spouseLinks)
    .where(or(eq(spouseLinks.personA, personId), eq(spouseLinks.personB, personId)));
  const result = [];
  for (const link of links) {
    const otherId = link.personA === personId ? link.personB : link.personA;
    const [other] = await db.select({ id: people.id, fullName: people.fullName, lastName: people.lastName }).from(people).where(and(eq(people.id, otherId), isNull(people.deletedAt))).limit(1);
    if (!other) continue;
    result.push({
      person: { ...other, fullName: titleCase(other.fullName) },
      status: link.status,
      marriageDate: dateOf(link.marriageYear, link.marriageMonth, link.marriageDay),
    });
  }
  return result.sort((x, y) => x.person.fullName.localeCompare(y.person.fullName));
}
