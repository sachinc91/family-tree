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
