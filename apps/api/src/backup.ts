// Weekly backup (Vision Doc §7.6.1): a copy of the database goes into a separate, private
// backup storage area in the same Cloudflare account, and the 4 most recent copies are kept.
//
// Photos are NOT copied weekly (Owner, 2026-12-13: R2 needs a card, and copying photos into
// Workers KV would store every photo twice inside the same free 1 GB; they chose "Database
// only, weekly", with photos covered by the monthly download, §7.6.2). §7.6.1 still says
// photos are copied weekly and needs the owner's edit.
import { drizzle } from "drizzle-orm/d1";
import { admin, nameWords, people, photos, spouseLinks } from "./db/schema.ts";
import type { AppEnv } from "./env.ts";

/** How many weekly copies are kept (§7.6.1). */
export const KEEP_COPIES = 4;
/** Every backup key starts with this, so a listing finds them all. */
export const DB_PREFIX = "db/";

export type Backup = {
  madeAt: string;
  people: unknown[];
  spouseLinks: unknown[];
  /** What each photo is, so a restore knows which files to put back (§7.6.2 holds the files). */
  photos: unknown[];
  /** The Marathi spellings, including the corrected ones (8.3). */
  nameWords: unknown[];
  /** Includes the password hash, never the password itself (9.2.4, 7.6.3). */
  admin: unknown[];
};

/** The whole database as one object, ready to be written out. */
export async function readDatabase(env: AppEnv["Bindings"], madeAt: string): Promise<Backup> {
  const db = drizzle(env.DB);
  return {
    madeAt,
    people: await db.select().from(people),
    spouseLinks: await db.select().from(spouseLinks),
    photos: await db.select().from(photos),
    nameWords: await db.select().from(nameWords),
    admin: await db.select().from(admin),
  };
}

/**
 * Which copies to remove so that only the newest `keep` are left (§7.6.1). Keys are named
 * after the moment they were made, so they sort oldest first.
 */
export function oldCopies(keys: string[], keep = KEEP_COPIES): string[] {
  const sorted = [...keys].sort();
  return sorted.slice(0, Math.max(0, sorted.length - keep));
}

/** The weekly job: write this week's copy, then drop anything older than the 4 kept. */
export async function runWeeklyBackup(env: AppEnv["Bindings"], now: Date): Promise<string> {
  const madeAt = now.toISOString();
  const key = `${DB_PREFIX}${madeAt.replace(/[:.]/g, "-")}.json`;
  const backup = await readDatabase(env, madeAt);
  await env.BACKUPS.put(key, JSON.stringify(backup), { metadata: { madeAt } });
  const listed = await env.BACKUPS.list({ prefix: DB_PREFIX });
  for (const old of oldCopies(listed.keys.map((k) => k.name))) await env.BACKUPS.delete(old);
  return key;
}
