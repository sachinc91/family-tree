// Direct access to the local e2e D1 database, standing in for "the owner edits the
// admin row in the database" (9.2.2) and "a tester reads the admin row" (AC-ft-172).
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { STATE_DIR } from "./global-setup.ts";

const API_DIR = resolve(STATE_DIR, "../../apps/api");

function wrangler(args: string[]): string {
  return execFileSync("corepack", ["pnpm", "exec", "wrangler", ...args], {
    cwd: API_DIR,
    encoding: "utf8",
    shell: true,
    env: { ...process.env, COREPACK_ENABLE_DOWNLOAD_PROMPT: "0", WRANGLER_HIDE_BANNER: "true" },
  });
}

function sqlLiteral(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

/** The owner replaces the stored password hash (9.2.2). */
export function setAdminPasswordHash(hash: string): void {
  const file = join(mkdtempSync(join(tmpdir(), "ft-sql-")), "set-hash.sql");
  writeFileSync(file, `UPDATE admin SET password_hash = ${sqlLiteral(hash)};`);
  wrangler(["d1", "execute", "DB", "--local", "--persist-to", STATE_DIR, "--file", file]);
}

/** A tester reads the admin row exactly as stored. */
export function readAdminRow(): { username: string; password_hash: string } {
  const out = wrangler([
    "d1", "execute", "DB", "--local", "--persist-to", STATE_DIR, "--json",
    "--command", '"SELECT username, password_hash FROM admin"',
  ]);
  const parsed = JSON.parse(out.slice(out.indexOf("["))) as { results: { username: string; password_hash: string }[] }[];
  const row = parsed[0]?.results[0];
  if (!row) throw new Error("No admin row in the e2e database");
  return row;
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
  const file = join(mkdtempSync(join(tmpdir(), "ft-sql-")), "statement.sql");
  writeFileSync(file, statement);
  wrangler(["d1", "execute", "DB", "--local", "--persist-to", STATE_DIR, "--file", file]);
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
  const rows = people.map(
    (p) => `INSERT INTO people (id, full_name, gender) VALUES (${sqlLiteral(p.id)}, ${sqlLiteral(p.fullName)}, ${sqlLiteral(p.gender)});`,
  );
  // Spouse links (UOW-07) point at people, so they go first.
  executeSql(["DELETE FROM spouse_links;", "DELETE FROM people;", ...rows].join("\n"));
}

/** How many people are stored, to check "nothing is saved" on Add. */
export function countPeople(): number {
  const out = wrangler([
    "d1", "execute", "DB", "--local", "--persist-to", STATE_DIR, "--json",
    "--command", '"SELECT count(*) AS n FROM people"',
  ]);
  const parsed = JSON.parse(out.slice(out.indexOf("["))) as { results: { n: number }[] }[];
  return parsed[0]!.results[0]!.n;
}
