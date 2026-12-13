// Photos (Vision Doc 1.7): the browser compresses to a JPG before upload (1.7.5); the server
// stores exactly that file and serves it only to a signed-in session (§7.1). The file lives in
// Workers KV (Owner, 2026-12-13: R2 needs a card; §9.2 still says R2 and needs their change).
import { and, asc, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type { Context } from "hono";
import { PHOTO_MESSAGES } from "@family-tree/shared";
import { people, photos } from "./db/schema.ts";
import type { AppEnv, Db } from "./env.ts";
import { findPerson } from "./people.ts";

/** 1.7.1: up to 20 photos per person. */
export const MAX_PHOTOS = 20;
/** 1.7.5: the browser sends a JPG of at most 500 KB, at most 2,048 px on its longest side. */
export const MAX_BYTES = 500 * 1024;
export const MAX_PIXELS = 2048;
/** 1.7.6: how much the site's photo storage holds, in bytes (KV's free 1 GB, less a margin). */
const STORAGE_LIMIT = 950_000_000;

export type StoredPhoto = { id: string; width: number; height: number; bytes: number };

/** A person's photos, oldest first, as the record shows them (8.4). */
export async function photosOf(db: Db, personId: string): Promise<StoredPhoto[]> {
  const rows = await db
    .select({ id: photos.id, width: photos.width, height: photos.height, bytes: photos.bytes })
    .from(photos)
    .where(eq(photos.personId, personId))
    .orderBy(asc(photos.createdAt), asc(photos.id));
  return rows;
}

/**
 * POST /api/people/{id}/photos (§11): the browser-compressed JPG, sent as the request body.
 * 415 when it isn't a JPG, 413 when it is over 500 KB or 2,048 px, 422 at 20 photos,
 * 507 when photo storage is full (1.7.6). A rejected photo changes nothing (1.7.4).
 */
export async function addPhoto(c: Context<AppEnv>) {
  const db = drizzle(c.env.DB);
  const person = await findPerson(db, c.req.param("id")!);
  if (!person) return c.body(null, 404);

  const [{ n }] = await db
    .select({ n: sql<number>`count(*)` })
    .from(photos)
    .where(eq(photos.personId, person.id));
  if (n >= MAX_PHOTOS) return c.json({ errors: [{ field: "photo", message: PHOTO_MESSAGES.tooManyPhotos }] }, 422);

  const file = new Uint8Array(await c.req.arrayBuffer());
  const size = jpegSize(file);
  if (!size) return c.json({ errors: [{ field: "photo", message: PHOTO_MESSAGES.photoRefused }] }, 415);
  if (file.byteLength > MAX_BYTES || Math.max(size.width, size.height) > MAX_PIXELS) {
    return c.json({ errors: [{ field: "photo", message: PHOTO_MESSAGES.photoRefused }] }, 413);
  }

  const [{ stored }] = await db.select({ stored: sql<number>`coalesce(sum(${photos.bytes}), 0)` }).from(photos);
  if (stored + file.byteLength > STORAGE_LIMIT) {
    return c.json({ errors: [{ field: "photo", message: PHOTO_MESSAGES.storageFull }] }, 507);
  }

  const id = crypto.randomUUID();
  const objectKey = `people/${person.id}/${id}.jpg`;
  await c.env.PHOTOS.put(objectKey, file);
  await db.insert(photos).values({
    id,
    personId: person.id,
    objectKey,
    width: size.width,
    height: size.height,
    bytes: file.byteLength,
    createdAt: new Date().toISOString(),
  });
  return c.json({ id, width: size.width, height: size.height, bytes: file.byteLength }, 201);
}

/**
 * GET /api/photos/{id} (§11): the stored JPG. The session check in front of every /api/*
 * route means a copied address shows nothing to a visitor who isn't signed in (§7.1).
 */
export async function getPhotoFile(c: Context<AppEnv>) {
  const db = drizzle(c.env.DB);
  const [row] = await db.select().from(photos).where(eq(photos.id, c.req.param("id")!));
  if (!row) return c.body(null, 404);
  const file = await c.env.PHOTOS.get(row.objectKey, "arrayBuffer");
  if (!file) return c.body(null, 404);
  return new Response(file, {
    headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=3600" },
  });
}

/**
 * The pixel size of a JPG, or null when the bytes aren't a JPG at all. Read from the frame
 * header, so a file that only claims to be a JPG is refused (415) rather than stored.
 */
export function jpegSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.byteLength < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = 2;
  while (at + 9 < bytes.byteLength) {
    if (bytes[at] !== 0xff) return null;
    const marker = bytes[at + 1]!;
    // Start-of-frame markers carry the size; C4, C8 and CC are other tables, not frames.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: view.getUint16(at + 5), width: view.getUint16(at + 7) };
    }
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd9)) at += 2;
    else at += 2 + view.getUint16(at + 2);
  }
  return null;
}

/**
 * PUT /api/people/{id}/profile-photo {photoId} (§11): marks one of the person's photos as the
 * profile photo, or clears it with null (1.7.2, 1.7.3). A photo of someone else is refused.
 */
export async function setProfilePhoto(c: Context<AppEnv>) {
  const db = drizzle(c.env.DB);
  const person = await findPerson(db, c.req.param("id")!);
  if (!person) return c.body(null, 404);
  const body = (await c.req.json().catch(() => null)) as { photoId?: unknown } | null;
  const photoId = typeof body?.photoId === "string" ? body.photoId : null;
  if (photoId !== null) {
    const [photo] = await db.select({ id: photos.id }).from(photos).where(and(eq(photos.id, photoId), eq(photos.personId, person.id)));
    if (!photo) return c.json({ errors: [{ field: "photo", message: PHOTO_MESSAGES.photoGone }] }, 422);
  }
  await db.update(people).set({ profilePhotoId: photoId }).where(eq(people.id, person.id));
  return c.body(null, 200);
}

/**
 * DELETE /api/photos/{id} (§11): the photo is gone for good (1.7.7). If it was the profile
 * photo, the person's node goes back to the gender avatar (1.7.3).
 */
export async function deletePhoto(c: Context<AppEnv>) {
  const db = drizzle(c.env.DB);
  const [row] = await db.select().from(photos).where(eq(photos.id, c.req.param("id")!));
  if (!row) return c.body(null, 404);
  await c.env.PHOTOS.delete(row.objectKey);
  await db.batch([
    db.delete(photos).where(eq(photos.id, row.id)),
    db.update(people).set({ profilePhotoId: null }).where(eq(people.profilePhotoId, row.id)),
  ]);
  return c.body(null, 204);
}
