// The restore command (Vision Doc §7.6.4): turns a weekly backup copy into the SQL that
// loads it into an empty database, so the same people, links and stories come back.
//
// Run from the repo root:
//   corepack pnpm restore-backup <backup.json> > restore.sql
// then apply it:
//   cd apps/api && corepack pnpm exec wrangler d1 execute DB --remote --file ../../restore.sql
//
// The steps for the owner, including downloading the copy, are in docs/restore-backup.md.
import { readFileSync } from "node:fs";

type Row = Record<string, string | number | null>;
type Backup = { madeAt: string; people: Row[]; spouseLinks: Row[]; photos: Row[]; admin: Row[] };

/** SQLite column names, in the order the tables declare them. */
const COLUMNS = {
  people: {
    id: "id",
    fullName: "full_name",
    gender: "gender",
    birthYear: "birth_year",
    birthMonth: "birth_month",
    birthDay: "birth_day",
    status: "status",
    deathYear: "death_year",
    deathMonth: "death_month",
    deathDay: "death_day",
    contactNumber: "contact_number",
    alternateContactNumber: "alternate_contact_number",
    homeAddress: "home_address",
    mapLink: "map_link",
    story: "story",
    fatherId: "father_id",
    motherId: "mother_id",
    version: "version",
    deletedAt: "deleted_at",
    profilePhotoId: "profile_photo_id",
  },
  spouseLinks: { personA: "person_a", personB: "person_b", status: "status", marriageYear: "marriage_year", marriageMonth: "marriage_month", marriageDay: "marriage_day" },
  photos: { id: "id", personId: "person_id", objectKey: "object_key", width: "width", height: "height", bytes: "bytes", createdAt: "created_at" },
  admin: { username: "username", passwordHash: "password_hash", ownPersonId: "own_person_id" },
} as const;

function literal(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return String(value);
  return `'${value.replace(/'/g, "''")}'`;
}

function insertsFor(table: string, columns: Record<string, string>, rows: Row[]): string[] {
  const names = Object.values(columns).join(", ");
  return rows.map((row) => {
    const values = Object.keys(columns)
      .map((field) => literal(row[field] as string | number | null))
      .join(", ");
    return `INSERT INTO ${table} (${names}) VALUES (${values});`;
  });
}

/**
 * The SQL that puts a backup into an empty database: people first, because links and photos
 * point at them, and the admin row last.
 */
export function sqlForRestore(backup: Backup): string {
  return [
    `-- Restored from the backup made at ${backup.madeAt}`,
    ...insertsFor("people", COLUMNS.people, backup.people ?? []),
    ...insertsFor("spouse_links", COLUMNS.spouseLinks, backup.spouseLinks ?? []),
    ...insertsFor("photos", COLUMNS.photos, backup.photos ?? []),
    ...insertsFor("admin", COLUMNS.admin, backup.admin ?? []),
    "",
  ].join("\n");
}

if (process.argv[1]?.endsWith("index.ts") && process.argv[2]) {
  const backup = JSON.parse(readFileSync(process.argv[2], "utf8")) as Backup;
  process.stdout.write(sqlForRestore(backup));
}
