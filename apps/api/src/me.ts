// The admin's own record (Vision Doc §7, 5.5): GET and PUT /api/me.
import { and, count, eq, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type { Context } from "hono";
import { admin, people } from "./db/schema.ts";
import type { AppEnv } from "./env.ts";

/** GET /api/me: the own record (null when none, or when that person was deleted, 5.3) and whether the tree is empty (7.2). */
export async function getMe(c: Context<AppEnv>) {
  const db = drizzle(c.env.DB);
  const [row] = await db.select({ own: admin.ownPersonId }).from(admin).limit(1);
  let ownPersonId: string | null = null;
  if (row?.own) {
    const [person] = await db
      .select({ id: people.id })
      .from(people)
      .where(and(eq(people.id, row.own), isNull(people.deletedAt)));
    ownPersonId = person?.id ?? null;
  }
  const [{ n }] = await db.select({ n: count() }).from(people).where(isNull(people.deletedAt));
  return c.json({ ownPersonId, treeIsEmpty: n === 0 });
}

/** PUT /api/me {personId}: picks the own record. A missing or deleted person can't be picked (5.3). */
export async function putMe(c: Context<AppEnv>) {
  const body = (await c.req.json().catch(() => null)) as { personId?: unknown } | null;
  const personId = typeof body?.personId === "string" ? body.personId : "";
  const db = drizzle(c.env.DB);
  const [person] = await db
    .select({ id: people.id })
    .from(people)
    .where(and(eq(people.id, personId), isNull(people.deletedAt)));
  if (!person) return c.body(null, 404);
  await db.update(admin).set({ ownPersonId: person.id });
  return c.body(null, 204);
}
