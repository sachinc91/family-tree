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
import { sqlForRestore, type Backup } from "./sql.ts";

if (process.argv[1]?.endsWith("index.ts") && process.argv[2]) {
  const backup = JSON.parse(readFileSync(process.argv[2], "utf8")) as Backup;
  process.stdout.write(sqlForRestore(backup));
}
