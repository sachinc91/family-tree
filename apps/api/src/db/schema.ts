// Drizzle view of the tables in migrations/. The SQL migrations are the source of truth;
// keep this file in step with them.
import { sqliteTable, text } from "drizzle-orm/sqlite-core";

export const admin = sqliteTable("admin", {
  username: text("username").notNull(),
  passwordHash: text("password_hash").notNull(),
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
