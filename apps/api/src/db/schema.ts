// Drizzle view of the tables in migrations/. The SQL migrations are the source of truth;
// keep this file in step with them.
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const admin = sqliteTable("admin", {
  username: text("username").notNull(),
  passwordHash: text("password_hash").notNull(),
});

export const people = sqliteTable("people", {
  id: text("id").primaryKey(),
  fullName: text("full_name").notNull(),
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
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const sessions = sqliteTable("sessions", {
  idHash: text("id_hash").primaryKey(),
  createdAt: text("created_at").notNull(),
  expiresAt: text("expires_at").notNull(),
  passwordFingerprint: text("password_fingerprint"), // 9.2.8
});

export const signInFailures = sqliteTable("sign_in_failures", {
  attemptedAt: text("attempted_at").notNull(), // 9.2.6
});
