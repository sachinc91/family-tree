// §11 people endpoints covered so far: search, read one, add, edit (Vision Doc 1–4, 8.2).
// Spouses are in spouses.ts; photos arrive with later units.
import { and, asc, eq, isNull, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type { BatchItem } from "drizzle-orm/batch";
import type { Context } from "hono";
import {
  ANCESTOR_MESSAGES,
  CHILDREN_MESSAGES,
  checkPersonFields,
  MOST_ANCESTORS,
  MOST_CHILDREN,
  PERSON_MESSAGES,
  parentBirthProblem,
  type FieldError,
  type Gender,
  type PartialDate,
  type PersonFields,
  readDate,
  titleCase,
} from "@family-tree/shared";
import { admin, people } from "./db/schema.ts";
import { composeName, refreshNames } from "./names.ts";
import { photosOf } from "./photos.ts";
import { relativesOf } from "./relatives.ts";
import { readSpouses, spouseErrors, spousesOf, spouseStatements, type SpouseChoice } from "./spouses.ts";
import type { AppEnv } from "./env.ts";

type Db = ReturnType<typeof drizzle>;
type PersonRow = typeof people.$inferSelect;

function dateOf(year: number | null, month: number | null, day: number | null): PartialDate | null {
  return year === null ? null : { year, month, day };
}

const birthOf = (row: PersonRow) => dateOf(row.birthYear, row.birthMonth, row.birthDay);

export async function findPerson(db: Db, id: string | null): Promise<PersonRow | undefined> {
  if (!id) return undefined;
  const [row] = await db.select().from(people).where(and(eq(people.id, id), isNull(people.deletedAt))).limit(1);
  return row;
}

/** §11 Person, limited to the fields built so far. */
async function toPerson(db: Db, row: PersonRow, extra: { storyShortened?: boolean } = {}) {
  const link = async (id: string | null) => {
    const parent = await findPerson(db, id);
    return parent ? { id: parent.id, fullName: titleCase(parent.fullName), lastName: parent.lastName } : null;
  };
  return {
    id: row.id,
    version: row.version,
    fullName: titleCase(row.fullName),
    firstName: row.firstName,
    lastName: row.lastName,
    gender: row.gender,
    birthDate: birthOf(row),
    status: row.status,
    deathDate: dateOf(row.deathYear, row.deathMonth, row.deathDay),
    contactNumber: row.contactNumber,
    alternateContactNumber: row.alternateContactNumber,
    homeAddress: row.homeAddress,
    mapLink: row.mapLink,
    story: row.story,
    father: await link(row.fatherId),
    mother: await link(row.motherId),
    spouses: await spousesOf(db, row.id),
    profilePhotoId: row.profilePhotoId ?? null, // 1.7.2, shown on the node and the record
    ...extra,
  };
}

/** The checked fields as table columns. */
function toColumns({ birthDate, deathDate, ...rest }: PersonFields) {
  return {
    ...rest,
    fullName: composeName(rest.firstName, null, rest.lastName), // the middle name follows, in the same batch
    birthYear: birthDate?.year ?? null,
    birthMonth: birthDate?.month ?? null,
    birthDay: birthDate?.day ?? null,
    deathYear: deathDate?.year ?? null,
    deathMonth: deathDate?.month ?? null,
    deathDay: deathDate?.day ?? null,
  };
}

async function readBody(c: Context<AppEnv>): Promise<Record<string, unknown>> {
  try {
    const body = await c.req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

// ---------------------------------------------------------------------------
// Parents (2.1, 2.7.1, 2.7.4, 2.8, 2.9.4.2, 3.1, 3.3, 3.5)

type ParentRole = "father" | "mother";

/** A parent as the rules see them: an existing person, or one to create with this save (1.11.2). */
type Parent = { id: string; fullName: string; gender: Gender; birthDate: PartialDate | null; create?: PersonFields };

type ParentsResult = { father: Parent | null; mother: Parent | null; errors: FieldError[] };

/**
 * Reads §11 PersonInput father / mother: `{id}` (an existing person), `{new: {fullName, gender}}`
 * (created only if the whole save succeeds), or null (unknown).
 */
async function readParents(db: Db, input: Record<string, unknown>): Promise<ParentsResult> {
  const errors: FieldError[] = [];
  const read = async (role: ParentRole): Promise<Parent | null> => {
    const value = input[role] as Record<string, unknown> | null | undefined;
    if (!value || typeof value !== "object") return null;
    if (value.new && typeof value.new === "object") {
      const checked = checkPersonFields(value.new as Record<string, unknown>);
      if (!checked.ok) {
        for (const e of checked.errors) errors.push({ field: role, message: e.message });
        return null;
      }
      const { firstName, lastName, gender, birthDate } = checked.value;
      return { id: crypto.randomUUID(), fullName: titleCase(composeName(firstName, null, lastName)), gender, birthDate, create: checked.value };
    }
    const existing = typeof value.id === "string" ? await findPerson(db, value.id) : undefined;
    if (!existing) {
      errors.push({ field: role, message: PERSON_MESSAGES.personGone });
      return null;
    }
    return { id: existing.id, fullName: titleCase(existing.fullName), gender: existing.gender, birthDate: birthOf(existing) };
  };
  return { father: await read("father"), mother: await read("mother"), errors };
}

/** Is `candidate` this person or one of their descendants? (2.7.1, by a recursive query.) */
async function isSelfOrDescendant(db: Db, personId: string, candidateId: string): Promise<boolean> {
  if (personId === candidateId) return true;
  const result = await db.all<{ id: string }>(sql`
    WITH RECURSIVE descendants(id) AS (
      SELECT id FROM people WHERE father_id = ${personId} OR mother_id = ${personId}
      UNION
      SELECT p.id FROM people p JOIN descendants d ON p.father_id = d.id OR p.mother_id = d.id
    )
    SELECT id FROM descendants WHERE id = ${candidateId} LIMIT 1`);
  return result.length > 0;
}

function birthMessage(problem: "bornBefore" | "earlierYear"): string {
  return problem === "bornBefore" ? PERSON_MESSAGES.parentBornBefore : PERSON_MESSAGES.parentEarlierYear;
}

/** Every lineage rule for one save; all broken rules come back together (2.10). */
async function lineageErrors(
  db: Db,
  personId: string | null,
  fullName: string,
  birthDate: PartialDate | null,
  parents: ParentsResult,
): Promise<FieldError[]> {
  const errors: FieldError[] = [];
  for (const role of ["father", "mother"] as const) {
    const parent = parents[role];
    if (!parent) continue;
    // 2.7.4: a father is Male and a mother is Female.
    if (role === "father" && parent.gender !== "MALE") errors.push({ field: role, message: PERSON_MESSAGES.fatherMale });
    if (role === "mother" && parent.gender !== "FEMALE") errors.push({ field: role, message: PERSON_MESSAGES.motherFemale });
    // 2.7.1: no one can become their own ancestor (only possible for someone already saved).
    if (personId && !parent.create && (await isSelfOrDescendant(db, personId, parent.id))) {
      errors.push({ field: role, message: PERSON_MESSAGES.ownAncestor(fullName) });
    }
    // 2.8, 2.9.4.2: the parent is born before the child.
    const problem = parentBirthProblem(parent.birthDate, birthDate);
    if (problem) errors.push({ field: role, message: birthMessage(problem) });
  }

  // 2.8, 2.9.4.2 the other way round: a changed birth date must still be before every child's.
  if (personId && birthDate) {
    const children = await db
      .select()
      .from(people)
      .where(and(isNull(people.deletedAt), or(eq(people.fatherId, personId), eq(people.motherId, personId))));
    const problems = new Set(children.map((child) => parentBirthProblem(birthDate, birthOf(child))).filter((p) => p !== null));
    for (const problem of problems) errors.push({ field: "birthDate", message: birthMessage(problem) });
  }
  return errors;
}

// ---------------------------------------------------------------------------
// Endpoints

export async function getPerson(c: Context<AppEnv>) {
  const db = drizzle(c.env.DB);
  const row = await findPerson(db, c.req.param("id")!);
  if (!row) return c.body(null, 404);
  // The full record also lists the labeled relatives (6.6); a save's answer doesn't need them.
  return c.json({ ...(await toPerson(db, row)), relatives: await relativesOf(db, row), photos: await photosOf(db, row.id) });
}

type Checked = { fields: PersonFields; parents: ParentsResult; spouses: SpouseChoice[]; storyShortened: boolean };

/** 2.9.5: "today" is the admin's device date, sent with each save; the server's date if missing. */
export function todayOf(input: Record<string, unknown>): PartialDate {
  const sent = readDate(input.today);
  if (sent && sent.month !== null) return sent;
  const now = new Date();
  return { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1, day: now.getUTCDate() };
}

/** Every rule for one save, checked together (1.1.5, 2.10). */
async function checkSave(db: Db, personId: string | null, input: Record<string, unknown>): Promise<Checked | FieldError[]> {
  const today = todayOf(input);
  const checked = checkPersonFields(input, today);
  const parents = await readParents(db, input);
  const spouses = await readSpouses(db, input);
  const errors = [...(checked.ok ? [] : checked.errors), ...parents.errors, ...spouses.errors];
  if (checked.ok) {
    const { firstName, lastName, birthDate, deathDate } = checked.value;
    // Messages name the person as the screens show them now; a new or renamed person has only
    // the two names that were typed.
    const before = await findPerson(db, personId);
    const fullName = titleCase(before?.firstName === firstName && before.lastName === lastName ? before.fullName : composeName(firstName, null, lastName));
    errors.push(...(await lineageErrors(db, personId, fullName, birthDate, parents)));
    const link = (p: Parent | null) => (p ? { id: p.id, fullName: p.fullName } : null);
    errors.push(
      ...(await spouseErrors(
        db,
        {
          id: personId,
          fullName,
          birthDate,
          deathDate,
          fatherId: parents.father?.id ?? null,
          motherId: parents.mother?.id ?? null,
          father: link(parents.father),
          mother: link(parents.mother),
        },
        spouses.spouses,
        today,
      )),
    );
  }
  if (!checked.ok || errors.length > 0) return errors;
  return { fields: checked.value, parents, spouses: spouses.spouses, storyShortened: checked.storyShortened };
}

/** New parents created with this save (1.11.2): written in the same batch as the person. */
function newParentInserts(db: Db, parents: ParentsResult, now: string) {
  return [parents.father, parents.mother]
    .filter((p): p is Parent & { create: PersonFields } => Boolean(p?.create))
    .map((p) => db.insert(people).values({ id: p.id, ...toColumns(p.create), createdAt: now, updatedAt: now }));
}

/** One D1 batch: all of it is written, or none of it (1.1.5). New parents go first, since the person points at them. */
async function runInOrder(db: Db, statements: BatchItem<"sqlite">[]) {
  const [first, ...rest] = statements;
  await db.batch([first!, ...rest]);
}

const parentColumns = (parents: ParentsResult) => ({
  fatherId: parents.father?.id ?? null,
  motherId: parents.mother?.id ?? null,
});

/** POST /api/people: 201 Person, or 422 with every broken rule and nothing created (1.1.5, 1.11.2). */
export async function addPerson(c: Context<AppEnv>) {
  const db = drizzle(c.env.DB);
  const result = await checkSave(db, null, await readBody(c));
  if (Array.isArray(result)) return c.json({ errors: result }, 422);

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const insert = db
    .insert(people)
    .values({ id, ...toColumns(result.fields), ...parentColumns(result.parents), createdAt: now, updatedAt: now });
  const spouseWrites = spouseStatements(db, id, result.spouses, now);
  await runInOrder(db, [...newParentInserts(db, result.parents, now), insert, ...spouseWrites.creates, ...spouseWrites.links, db.run(refreshNames())]);
  const row = (await findPerson(db, id))!;
  // 1.8.2: storyShortened is true right after a save that cut the story (§11 Person).
  return c.json(await toPerson(db, row, { storyShortened: result.storyShortened }), 201);
}

/**
 * PUT /api/people/{id}: 200 Person, 404, 409, or 422 with nothing saved (1.1.5).
 * Replacing or removing a parent needs no confirmation (3.3, 3.5): the new value is saved.
 *
 * 4.2: the save carries the `version` the admin opened. If the person has been saved since
 * (another browser or device), nothing is saved and the answer is 409 {current: Person},
 * so no save silently overwrites a newer change. "Overwrite with my changes" sends the
 * newer version number back.
 */
export async function editPerson(c: Context<AppEnv>) {
  const db = drizzle(c.env.DB);
  const id = c.req.param("id")!;
  const existing = await findPerson(db, id);
  if (!existing) return c.body(null, 404);

  const input = await readBody(c);
  if (input.version !== existing.version) return c.json({ current: await toPerson(db, existing) }, 409);

  const result = await checkSave(db, id, input);
  if (Array.isArray(result)) return c.json({ errors: result }, 422);

  const now = new Date().toISOString();
  // Only the version that was checked is updated, so two saves at once can't both win (4.2).
  const update = db
    .update(people)
    .set({ ...toColumns(result.fields), ...parentColumns(result.parents), version: sql`${people.version} + 1`, updatedAt: now })
    .where(and(eq(people.id, id), eq(people.version, existing.version)));
  const spouseWrites = spouseStatements(db, id, result.spouses, now);
  await runInOrder(db, [...newParentInserts(db, result.parents, now), update, ...spouseWrites.creates, ...spouseWrites.links, db.run(refreshNames())]);
  const row = (await findPerson(db, id))!;
  return c.json(await toPerson(db, row, { storyShortened: result.storyShortened }));
}

/**
 * POST /api/people/{id}/ancestors {ancestors: [{firstName, lastName, deceased}]} (Owner, 2026-12-20):
 * a whole father line at once, the father first. Only for a person with no father: 409 if one is
 * set (also when one was added since the screen opened). Each new person is Male and the father
 * of the one before; the person's mother is left as she is. 201 {ids}, or 422 with every broken
 * rule and nothing saved. All of it is one batch (1.1.5).
 */
export async function addAncestors(c: Context<AppEnv>) {
  const db = drizzle(c.env.DB);
  const person = await findPerson(db, c.req.param("id")!);
  if (!person) return c.body(null, 404);
  if (person.fatherId && (await findPerson(db, person.fatherId))) {
    return c.json({ errors: [{ field: null, message: ANCESTOR_MESSAGES.fatherAlready }] }, 409);
  }

  const input = await readBody(c);
  const sent = Array.isArray(input.ancestors) ? (input.ancestors as unknown[]) : [];
  if (sent.length === 0) return c.json({ errors: [{ field: "ancestors", message: ANCESTOR_MESSAGES.noNames }] }, 422);
  if (sent.length > MOST_ANCESTORS) return c.json({ errors: [{ field: "ancestors", message: ANCESTOR_MESSAGES.tooMany }] }, 422);

  const errors: FieldError[] = [];
  const fields: PersonFields[] = [];
  sent.forEach((entry, index) => {
    const line = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
    const checked = checkPersonFields({
      firstName: line.firstName,
      lastName: line.lastName,
      gender: "MALE", // 2.7.4: every one of them is a father
      status: line.deceased === true ? "DECEASED" : "ALIVE",
    });
    if (checked.ok) fields.push(checked.value);
    else for (const e of checked.errors) errors.push({ field: "ancestors", message: ANCESTOR_MESSAGES.line(index + 1, e.message) });
  });
  if (errors.length > 0) return c.json({ errors }, 422);

  const now = new Date().toISOString();
  const ids = fields.map(() => crypto.randomUUID());
  // The oldest first, so each father exists before the son that points at him.
  const inserts = fields
    .map((f, i) => db.insert(people).values({ id: ids[i]!, ...toColumns(f), fatherId: ids[i + 1] ?? null, createdAt: now, updatedAt: now }))
    .reverse();
  // The version goes up, so an Edit form opened before this can't quietly remove the new father (4.2).
  const link = db
    .update(people)
    .set({ fatherId: ids[0]!, version: sql`${people.version} + 1`, updatedAt: now })
    .where(and(eq(people.id, person.id), or(isNull(people.fatherId), eq(people.fatherId, person.fatherId ?? ""))));
  await runInOrder(db, [...inserts, link, db.run(refreshNames())]);
  return c.json({ ids }, 201);
}

/**
 * POST /api/people/{id}/children {otherParentId, children: [{firstName, lastName, gender}]}
 * (Owner, 2026-12-20): many children at once, by name and gender. The person is their father or
 * mother by gender; the other parent is one of the person's spouses, or null when not known.
 * 201 {ids}, or 422 with every broken rule and nothing saved. All of it is one batch (1.1.5).
 */
export async function addChildren(c: Context<AppEnv>) {
  const db = drizzle(c.env.DB);
  const person = await findPerson(db, c.req.param("id")!);
  if (!person) return c.body(null, 404);

  const input = await readBody(c);
  const sent = Array.isArray(input.children) ? (input.children as unknown[]) : [];
  if (sent.length === 0) return c.json({ errors: [{ field: "children", message: CHILDREN_MESSAGES.noChildren }] }, 422);
  if (sent.length > MOST_CHILDREN) return c.json({ errors: [{ field: "children", message: CHILDREN_MESSAGES.tooMany }] }, 422);

  const errors: FieldError[] = [];
  let other: PersonRow | undefined;
  if (typeof input.otherParentId === "string") {
    other = await findPerson(db, input.otherParentId);
    if (!other) errors.push({ field: "otherParent", message: PERSON_MESSAGES.personGone });
    else if (!(await spousesOf(db, person.id)).some((s) => s.person.id === other!.id)) {
      errors.push({ field: "otherParent", message: CHILDREN_MESSAGES.otherParentNotSpouse });
    } else if (other.gender === person.gender) errors.push({ field: "otherParent", message: CHILDREN_MESSAGES.otherParentSameGender });
  }

  const fields: PersonFields[] = [];
  sent.forEach((entry, index) => {
    const child = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
    const checked = checkPersonFields({ firstName: child.firstName, lastName: child.lastName, gender: child.gender });
    if (checked.ok) fields.push(checked.value);
    else for (const e of checked.errors) errors.push({ field: "children", message: CHILDREN_MESSAGES.child(index + 1, e.message) });
  });
  if (errors.length > 0) return c.json({ errors }, 422);

  // 2.7.4: the man is the father and the woman the mother.
  const father = person.gender === "MALE" ? person.id : (other?.id ?? null);
  const mother = person.gender === "FEMALE" ? person.id : (other?.id ?? null);
  const now = new Date().toISOString();
  const ids = fields.map(() => crypto.randomUUID());
  const inserts = fields.map((f, i) =>
    db.insert(people).values({ id: ids[i]!, ...toColumns(f), fatherId: father, motherId: mother, createdAt: now, updatedAt: now }),
  );
  await runInOrder(db, [...inserts, db.run(refreshNames())]);
  return c.json({ ids }, 201);
}

/** 5.2.3: the answer to "Who is your favourite hero?", compared without regard to case. */
const DELETE_ANSWER = "shaktiman";

/**
 * DELETE /api/people/{id} (5): the person is hidden, not erased. Their record and every link
 * stay in the database (5.2.2) but no screen, search or picker shows them again (5.3), and
 * the relatives worked out through them disappear from views (5.4). Nothing restores them.
 */
export async function deletePerson(c: Context<AppEnv>) {
  // 5.2.3: checked here, not only on the screen, so the question can't be skipped.
  const body = (await c.req.json().catch(() => null)) as { answer?: unknown } | null;
  const answer = typeof body?.answer === "string" ? body.answer.trim().toLowerCase() : "";
  // 403, not 401: the admin is still signed in.
  if (answer !== DELETE_ANSWER) return c.json({ message: "That answer is not right. Nothing was deleted." }, 403);
  const db = drizzle(c.env.DB);
  const row = await findPerson(db, c.req.param("id")!);
  if (!row) return c.body(null, 404);
  const hide = db.update(people).set({ deletedAt: new Date().toISOString() }).where(eq(people.id, row.id));
  // A deleted father or husband no longer gives anyone a middle name (5.4).
  await runInOrder(db, [hide, db.run(refreshNames())]);
  // 5.5: deleting the own record means the admin is asked for one again.
  await db.update(admin).set({ ownPersonId: null }).where(eq(admin.ownPersonId, row.id));
  return c.body(null, 204);
}
