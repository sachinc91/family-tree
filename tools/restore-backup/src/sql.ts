// Turning a weekly backup copy (Vision Doc §7.6.1) into the SQL that loads it into an empty
// database (§7.6.4). Pure: no files, no command line, so the tests can use it too.
export type Row = Record<string, string | number | null>;
export type Backup = { madeAt: string; people: Row[]; spouseLinks: Row[]; photos: Row[]; nameWords?: Row[]; admin: Row[] };

/** SQLite column names, in the order the tables declare them. */
const COLUMNS = {
  people: {
    id: "id",
    fullName: "full_name",
    firstName: "first_name",
    lastName: "last_name",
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
  nameWords: { english: "english", marathi: "marathi", checked: "checked", updatedAt: "updated_at" },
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

/** A copy made before names were split has only the full name: its first and last words. */
function withNameParts(row: Row): Row {
  if (typeof row.firstName === "string") return row;
  const words = String(row.fullName ?? "").trim().split(/\s+/);
  return { ...row, firstName: words[0] ?? "", lastName: words.length > 1 ? words[words.length - 1]! : "" };
}

/**
 * The SQL that puts a backup into an empty database: people first, because links and photos
 * point at them, and the admin row last.
 */
export function sqlForRestore(backup: Backup): string {
  return [
    `-- Restored from the backup made at ${backup.madeAt}`,
    ...insertsFor("people", COLUMNS.people, (backup.people ?? []).map(withNameParts)),
    ...insertsFor("spouse_links", COLUMNS.spouseLinks, backup.spouseLinks ?? []),
    ...insertsFor("photos", COLUMNS.photos, backup.photos ?? []),
    ...insertsFor("name_words", COLUMNS.nameWords, (backup.nameWords ?? []).map((row) => ({ checked: 0, ...row }))),
    ...insertsFor("admin", COLUMNS.admin, backup.admin ?? []),
    "",
  ].join("\n");
}
