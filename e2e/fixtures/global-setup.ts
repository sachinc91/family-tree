// Seeds a fresh local D1 database before the e2e run.
//
// Contracts this sets for the UOW-01 build (the tests define them; the build follows):
// - apps/api/wrangler.jsonc declares a D1 binding named "DB" and its migrations folder.
// - The migrations create   admin(username TEXT, password_hash TEXT)          (9.2.2)
//                       and  people(id TEXT PRIMARY KEY, full_name TEXT, gender TEXT, ...)
//   Any further people columns must have defaults, so this minimal insert works.
// - packages/shared/src/password.ts exports  hashPassword(password: string): Promise<string>
//   (PBKDF2-SHA256, random salt; the same function the hash command uses, 9.2.7).
// - `pnpm run e2e:serve` (root) starts the one Worker (screens + API) on port 8787,
//   persisting local state to e2e/.state.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { hashPassword } from "../../packages/shared/src/password.ts";
import { ADMIN, SEEDED_PERSON } from "./test-data.ts";

const here = dirname(fileURLToPath(import.meta.url));
export const STATE_DIR = resolve(here, "../.state");
const API_DIR = resolve(here, "../../apps/api");

function wrangler(...args: string[]) {
  execFileSync("corepack", ["pnpm", "exec", "wrangler", ...args], {
    cwd: API_DIR,
    stdio: "inherit",
    shell: true,
    env: { ...process.env, COREPACK_ENABLE_DOWNLOAD_PROMPT: "0" },
  });
}

export default async function globalSetup() {
  // Playwright starts the web server before this runs, and on Windows the running
  // server keeps the state folder open, so the data is reset inside the database
  // instead of deleting the folder. (Fixed during the UOW-01 build; no assertion changed.)
  mkdirSync(STATE_DIR, { recursive: true });

  wrangler("d1", "migrations", "apply", "DB", "--local", "--persist-to", STATE_DIR);

  const hash = (await hashPassword(ADMIN.password)).replaceAll("'", "''");
  const seedFile = join(STATE_DIR, "seed.sql");
  writeFileSync(
    seedFile,
    [
      "DELETE FROM sessions;",
      "DELETE FROM admin;",
      "DELETE FROM photos;", // UOW-17: photo rows point at people
      "DELETE FROM spouse_links;", // UOW-07: links point at people, so they go first
      "DELETE FROM people;",
      `INSERT INTO admin (username, password_hash) VALUES ('${ADMIN.username}', '${hash}');`,
      `INSERT INTO people (id, full_name, first_name, last_name, gender) VALUES ('${SEEDED_PERSON.id}', '${SEEDED_PERSON.fullName}', 'Ravi', 'Mehta', '${SEEDED_PERSON.gender}');`,
      `UPDATE admin SET own_person_id = '${SEEDED_PERSON.id}';`,
    ].join("\n"),
  );
  wrangler("d1", "execute", "DB", "--local", "--persist-to", STATE_DIR, "--file", seedFile);
}
