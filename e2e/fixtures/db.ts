// Direct access to the local e2e D1 database, standing in for "the owner edits the
// admin row in the database" (9.2.2) and "a tester reads the admin row" (AC-ft-172).
import { existsSync, readdirSync, statSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { STATE_DIR } from "./global-setup.ts";
import { nameParts } from "./test-data.ts";

// The tests change and read the local database directly, in milliseconds. (They used to start
// `wrangler d1 execute` for every call, which took seconds each and made the suite very slow.)
// This is the same file the running Worker uses (wrangler dev --persist-to e2e/.state).
const D1_DIR = join(STATE_DIR, "v3", "d1", "miniflare-D1DatabaseObject");
let databaseFile: string | undefined;

/** The Worker's database file: the newest one holding the admin table. */
function findDatabaseFile(): string {
  if (databaseFile && existsSync(databaseFile)) return databaseFile;
  const candidates = readdirSync(D1_DIR)
    .filter((f) => f.endsWith(".sqlite") && f !== "metadata.sqlite")
    .map((f) => join(D1_DIR, f))
    .filter((f) => {
      const db = new DatabaseSync(f, { readOnly: true });
      try {
        return db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'admin'").get() !== undefined;
      } finally {
        db.close();
      }
    })
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  if (!candidates[0]) throw new Error("No local D1 database with an admin table in " + D1_DIR);
  databaseFile = candidates[0];
  return databaseFile;
}

/** Run something against the database, waiting if the Worker holds it for a moment. */
function withDatabase<T>(run: (db: DatabaseSync) => T): T {
  const db = new DatabaseSync(findDatabaseFile());
  try {
    db.exec("PRAGMA busy_timeout = 10000;");
    return run(db);
  } finally {
    db.close();
  }
}

function sqlLiteral(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

/** The owner replaces the stored password hash (9.2.2). */
export function setAdminPasswordHash(hash: string): void {
  withDatabase((db) => db.prepare("UPDATE admin SET password_hash = ?").run(hash));
}

/** A tester reads the admin row exactly as stored. */
export function readAdminRow(): { username: string; password_hash: string } {
  const row = withDatabase((db) => db.prepare("SELECT username, password_hash FROM admin").get());
  if (!row) throw new Error("No admin row in the e2e database");
  return row as { username: string; password_hash: string };
}

// ---------------------------------------------------------------------------
// UOW-03 (test-first, 2026-12-13): moving the clock back on stored sign-in state,
// standing in for "29 days ago", "16 minutes after the lock started", etc.
//
// Contracts these set for the UOW-03 build (the tests define them; the build follows):
// - sessions.created_at and sessions.expires_at stay ISO-8601 UTC text, and a session's
//   age is decided only by those two columns (9.2.5, fixed 30-day expiry).
// - Wrong sign-in attempts are stored one row each in
//     sign_in_failures(attempted_at TEXT)   -- ISO-8601 UTC, like sessions
//   and the lock (9.2.6, 9.2.6.1, 9.2.6.2) is worked out from those rows alone, so
//   moving attempted_at back moves the lock back too.

function executeSql(statement: string): void {
  withDatabase((db) => db.exec(statement));
}

const ISO = "'%Y-%m-%dT%H:%M:%fZ'";

/** Every signed-in browser's session was started this many days earlier. */
export function ageSessions(days: number): void {
  const shift = `'-${days} days'`;
  executeSql(
    `UPDATE sessions SET created_at = strftime(${ISO}, created_at, ${shift}), expires_at = strftime(${ISO}, expires_at, ${shift});`,
  );
}

/** Every wrong sign-in attempt so far happened this many minutes earlier. */
export function ageSignInFailures(minutes: number): void {
  executeSql(`UPDATE sign_in_failures SET attempted_at = strftime(${ISO}, attempted_at, '-${minutes} minutes');`);
}

/**
 * Forget every wrong sign-in attempt, so one test's wrong passwords can't lock the next
 * test out (9.2.6). Before the UOW-03 build the table doesn't exist; that's ignored.
 */
export function clearSignInFailures(): void {
  try {
    executeSql("DELETE FROM sign_in_failures;");
  } catch (error) {
    const { stdout = "", stderr = "", message = "" } = error as { stdout?: string; stderr?: string; message?: string };
    if (!`${stdout}${stderr}${message}`.includes("no such table")) throw error;
  }
}

// ---------------------------------------------------------------------------
// UOW-04 (test-first, 2026-12-13): people in the e2e database.
// Contract: people(id, full_name, gender) stay as in 0001; every column a later
// migration adds must have a default (or allow NULL), so this minimal insert works.

export type SeedPerson = { id: string; fullName: string; gender: "MALE" | "FEMALE" };

/** Put the people table back to exactly these people (plus nothing else). */
export function resetPeople(people: readonly SeedPerson[]): void {
  const rows = people.map((p) => {
    const { firstName, lastName } = nameParts(p.fullName);
    const values = [p.id, p.fullName, firstName, lastName, p.gender].map(sqlLiteral).join(", ");
    return `INSERT INTO people (id, full_name, first_name, last_name, gender) VALUES (${values});`;
  });
  // Spouse links (UOW-07) point at people, so they go first.
  // Own record (UOW-16): by default the first person, so a test opens on the tree as before.
  const own = people[0] ? sqlLiteral(people[0].id) : "NULL";
  executeSql(["DELETE FROM photos;", "DELETE FROM spouse_links;", "DELETE FROM people;", "DELETE FROM name_words;", ...rows, `UPDATE admin SET own_person_id = ${own};`].join("\n"));
}

/** UOW-16: sets (or clears, with null) the admin's own record, as a first login would. */
export function setOwnPersonId(id: string | null): void {
  executeSql(`UPDATE admin SET own_person_id = ${id === null ? "NULL" : sqlLiteral(id)};`);
}

/** The own record as stored. */
export function readOwnPersonId(): string | null {
  return withDatabase((db) => (db.prepare("SELECT own_person_id AS o FROM admin").get() as { o: string | null }).o);
}

/** How many people are stored, to check "nothing is saved" on Add. */
export function countPeople(): number {
  return withDatabase((db) => (db.prepare("SELECT count(*) AS n FROM people").get() as { n: number }).n);
}

// ---------------------------------------------------------------------------
// UOW-15 (test-first, 2026-12-13): "a tester with database access" (AC-ft-83).
// Contract: a deleted person keeps their row and links; people.deleted_at is set (5.2.2).

export type StoredRow = {
  id: string;
  full_name: string;
  father_id: string | null;
  mother_id: string | null;
  deleted_at: string | null;
};

/** One person's row exactly as stored, deleted or not. */
export function readPersonRow(id: string): StoredRow | undefined {
  return withDatabase((db) => db.prepare("SELECT id, full_name, father_id, mother_id, deleted_at FROM people WHERE id = ?").get(id) as StoredRow | undefined);
}

/** How many stored spouse links involve this person, deleted or not. */
export function countSpouseLinksOf(id: string): number {
  return withDatabase((db) => (db.prepare("SELECT count(*) AS n FROM spouse_links WHERE person_a = ? OR person_b = ?").get(id, id) as { n: number }).n);
}

// ---------------------------------------------------------------------------
// UOW-17 (test-first, 2026-12-13): photos (1.7). The file lives in R2; this row records it.

export type PhotoRow = { id: string; person_id: string; width: number; height: number; bytes: number };

/** Every photo stored for a person, oldest first. */
export function readPhotos(personId: string): PhotoRow[] {
  return withDatabase(
    (db) =>
      db
        .prepare("SELECT id, person_id, width, height, bytes FROM photos WHERE person_id = ? ORDER BY created_at, id")
        .all(personId) as PhotoRow[],
  );
}

/** Photo rows for a person, standing in for photos that are already there (1.7.1: 20 per person). */
export function seedPhotos(personId: string, howMany: number): void {
  const rows = Array.from({ length: howMany }, (_, i) =>
    `INSERT INTO photos (id, person_id, object_key, width, height, bytes, created_at) VALUES ('seed-photo-${i}', ${sqlLiteral(personId)}, 'seed/${i}.jpg', 800, 600, 50000, '2026-12-01T00:0${i % 10}:00.000Z');`,
  );
  executeSql(rows.join("\n"));
}

/** Fills the site's photo storage (1.7.6), by recording one enormous stored photo. */
export function fillPhotoStorage(personId: string): void {
  executeSql(
    `INSERT INTO photos (id, person_id, object_key, width, height, bytes, created_at) VALUES ('storage-hog', ${sqlLiteral(personId)}, 'seed/hog.jpg', 1, 1, 950000000, '2026-12-01T00:00:00.000Z');`,
  );
}

/** Clears every photo row, so each test starts with none. */
export function resetPhotos(): void {
  executeSql("DELETE FROM photos;");
}

/** UOW-18: which photo is marked as a person's profile photo (1.7.2), as stored. */
export function readProfilePhotoId(personId: string): string | null {
  return withDatabase(
    (db) => (db.prepare("SELECT profile_photo_id AS p FROM people WHERE id = ?").get(personId) as { p: string | null } | undefined)?.p ?? null,
  );
}

/** UOW-19 (§7.6.4): loads restore SQL into the database, as the owner's wrangler command would. */
export function runSql(sql: string): void {
  executeSql(sql);
}

/** Empties every table, standing in for "an empty database" (§7.6.4). */
export function emptyDatabase(): void {
  executeSql("DELETE FROM photos;\nDELETE FROM spouse_links;\nDELETE FROM people;\nDELETE FROM admin;\nDELETE FROM sessions;\nDELETE FROM name_words;");
}

/**
 * UOW-21: fills the database with many people for the speed check (§7.4.2, a design target,
 * not a tested rule). Each person after the first gets the one before as their father, so the
 * tree has real links to draw. Returns the id to open the tree on.
 */
export function seedManyPeople(howMany: number): string {
  const rows: string[] = ["DELETE FROM photos;", "DELETE FROM spouse_links;", "DELETE FROM people;"];
  for (let i = 0; i < howMany; i++) {
    const father = i > 0 ? `'bulk-${i - 1}'` : "NULL";
    rows.push(
      `INSERT INTO people (id, full_name, gender, father_id) VALUES ('bulk-${i}', 'Person ${i}', '${i % 2 === 0 ? "MALE" : "FEMALE"}', ${father});`,
    );
  }
  const middle = Math.floor(howMany / 2);
  rows.push(`UPDATE admin SET own_person_id = 'bulk-${middle}';`);
  executeSql(rows.join("\n"));
  return `bulk-${middle}`;
}
