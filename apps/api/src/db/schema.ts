// Drizzle view of the tables in migrations/. The SQL migrations are the source of truth;
// keep this file in step with them.
import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const photos = sqliteTable("photos", {
  id: text("id").primaryKey(),
  personId: text("person_id").notNull(),
  objectKey: text("object_key").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  bytes: integer("bytes").notNull(),
  createdAt: text("created_at").notNull(),
});

export const admin = sqliteTable("admin", {
  username: text("username").notNull(),
  passwordHash: text("password_hash").notNull(),
  ownPersonId: text("own_person_id"),
});

export const people = sqliteTable("people", {
  id: text("id").primaryKey(),
  /** Built from the names below; see names.ts. */
  fullName: text("full_name").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  gender: text("gender", { enum: ["MALE", "FEMALE"] }).notNull(),
  contactNumber: text("contact_number"),
  alternateContactNumber: text("alternate_contact_number"),
  homeAddress: text("home_address"),
  mapLink: text("map_link"),
  birthYear: integer("birth_year"),
  birthMonth: integer("birth_month"),
  birthDay: integer("birth_day"),
  status: text("status", { enum: ["ALIVE", "DECEASED"] }).notNull().default("ALIVE"),
  deathYear: integer("death_year"),
  deathMonth: integer("death_month"),
  deathDay: integer("death_day"),
  story: text("story"),
  fatherId: text("father_id"),
  motherId: text("mother_id"),
  version: integer("version").notNull().default(1),
  /** 5.2.2: when the person was deleted; null while they are in the tree. */
  deletedAt: text("deleted_at"),
  profilePhotoId: text("profile_photo_id"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/** 2.6: one shared row per couple, ids in sorted order (person_a < person_b). */
export const spouseLinks = sqliteTable(
  "spouse_links",
  {
    personA: text("person_a").notNull(),
    personB: text("person_b").notNull(),
    status: text("status", { enum: ["CURRENT", "DIVORCED", "WIDOWED"] }).notNull(),
    marriageYear: integer("marriage_year"),
    marriageMonth: integer("marriage_month"),
    marriageDay: integer("marriage_day"),
  },
  (t) => [primaryKey({ columns: [t.personA, t.personB] })],
);

export const sessions = sqliteTable("sessions", {
  idHash: text("id_hash").primaryKey(),
  createdAt: text("created_at").notNull(),
  expiresAt: text("expires_at").notNull(),
  passwordFingerprint: text("password_fingerprint"), // 9.2.8
});

/** 8.3: how one word of a name is written in Marathi. */
export const nameWords = sqliteTable("name_words", {
  english: text("english").primaryKey(),
  marathi: text("marathi").notNull(),
  /** 1 once the admin has looked at it. A number, so a backup copy restores as it is. */
  checked: integer("checked").notNull().default(0),
  updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()),
});

export const signInFailures = sqliteTable("sign_in_failures", {
  attemptedAt: text("attempted_at").notNull(), // 9.2.6
});
