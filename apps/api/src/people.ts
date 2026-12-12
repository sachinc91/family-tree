// §11 people endpoints covered so far: read one, add, edit (Vision Doc 1, 4).
// Parents, spouses, dates, story and photos arrive with later units.
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type { Context } from "hono";
import { checkPersonFields } from "@family-tree/shared";
import { people } from "./db/schema.ts";
import type { AppEnv } from "./env.ts";

type PersonRow = typeof people.$inferSelect;

/** §11 Person, limited to the fields built so far. */
function toPerson(row: PersonRow) {
  return {
    id: row.id,
    version: row.version,
    fullName: row.fullName,
    gender: row.gender,
    contactNumber: row.contactNumber,
    alternateContactNumber: row.alternateContactNumber,
    homeAddress: row.homeAddress,
    mapLink: row.mapLink,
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

export async function getPerson(c: Context<AppEnv>) {
  const [row] = await drizzle(c.env.DB).select().from(people).where(eq(people.id, c.req.param("id")!)).limit(1);
  if (!row) return c.body(null, 404);
  return c.json(toPerson(row));
}

/** POST /api/people: 201 Person, or 422 with every broken rule and nothing created (1.1.5, 2.10). */
export async function addPerson(c: Context<AppEnv>) {
  const checked = checkPersonFields(await readBody(c));
  if (!checked.ok) return c.json({ errors: checked.errors }, 422);

  const now = new Date().toISOString();
  const [row] = await drizzle(c.env.DB)
    .insert(people)
    .values({ id: crypto.randomUUID(), ...checked.value, createdAt: now, updatedAt: now })
    .returning();
  return c.json(toPerson(row!), 201);
}

/**
 * PUT /api/people/{id}: 200 Person, 404, or 422 with nothing saved (1.1.5).
 * `version` is accepted but not yet compared; the concurrent-edit check (4.2, 409) is UOW-09.
 */
export async function editPerson(c: Context<AppEnv>) {
  const db = drizzle(c.env.DB);
  const id = c.req.param("id")!;
  const [existing] = await db.select({ id: people.id }).from(people).where(eq(people.id, id)).limit(1);
  if (!existing) return c.body(null, 404);

  const checked = checkPersonFields(await readBody(c));
  if (!checked.ok) return c.json({ errors: checked.errors }, 422);

  const [row] = await db
    .update(people)
    .set({ ...checked.value, version: sql`${people.version} + 1`, updatedAt: new Date().toISOString() })
    .where(eq(people.id, id))
    .returning();
  return c.json(toPerson(row!));
}
