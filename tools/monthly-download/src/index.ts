// The monthly download (Vision Doc §7.6.2): puts the latest weekly database copy and every
// photo into one folder on this computer, ready to be copied to the owner's own cloud drive.
// Keep that folder private: it holds contact details, addresses and photos (§7.6.3).
//
// Run from the repo root:
//   corepack pnpm monthly-download                 → downloads into backups/<today>
//   corepack pnpm monthly-download <folder>        → downloads into <folder>
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const API_DIR = join(import.meta.dirname, "..", "..", "..", "apps", "api");

function run(args: string[]): Buffer {
  return execFileSync("corepack", ["pnpm", "exec", "wrangler", ...args], {
    cwd: API_DIR,
    shell: true,
    maxBuffer: 256 * 1024 * 1024,
    env: { ...process.env, WRANGLER_HIDE_BANNER: "true" },
  });
}

function wrangler(...args: string[]): string {
  return run(args).toString("utf8");
}

/** Key names in a KV namespace, from wrangler's JSON listing. */
function keysIn(binding: string): string[] {
  const listed = wrangler("kv", "key", "list", "--binding", binding, "--remote");
  const json = listed.slice(listed.indexOf("["));
  return (JSON.parse(json) as { name: string }[]).map((k) => k.name);
}

function main(): void {
  const folder = process.argv[2] ?? join("backups", new Date().toISOString().slice(0, 10));
  mkdirSync(join(folder, "photos"), { recursive: true });

  // The newest weekly database copy (§7.6.1). Copies are named after the moment they were made.
  const copies = keysIn("BACKUPS").filter((k) => k.startsWith("db/")).sort();
  const newest = copies.at(-1);
  if (!newest) {
    console.error("No weekly database copy in the backup area yet. The copy runs early on Sunday, UTC (§7.6.1).");
    process.exit(1);
  }
  console.log(`Database copy: ${newest}`);
  writeFileSync(join(folder, "database.json"), run(["kv", "key", "get", `"${newest}"`, "--binding", "BACKUPS", "--remote", "--text"]));

  // Every photo file, since photos aren't in the weekly copy (§7.6.1, owner 2026-12-13).
  const photos = keysIn("PHOTOS");
  console.log(`Photos: ${photos.length}`);
  for (const [index, key] of photos.entries()) {
    // Photos are JPG files, so they are written as bytes, not as text.
    const file = join(folder, "photos", key.replace(/[\\/]/g, "_"));
    writeFileSync(file, run(["kv", "key", "get", `"${key}"`, "--binding", "PHOTOS", "--remote"]));
    if ((index + 1) % 25 === 0) console.log(`  ${index + 1} of ${photos.length}`);
  }
  writeFileSync(join(folder, "photo-keys.txt"), photos.join("\n") + "\n");

  console.log(`\nDone. Everything is in ${folder}.`);
  console.log("Copy that folder to your own cloud drive and keep it private (§7.6.3): never in a shared or public folder.");
}

main();
