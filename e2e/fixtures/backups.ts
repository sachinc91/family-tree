// Direct access to the local backup area (Vision Doc §7.6.1), standing in for "the owner
// looks in the backup storage area". Workers KV is kept locally as one SQLite index plus a
// file per value, in the same .state folder the running Worker uses.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { STATE_DIR } from "./global-setup.ts";

const KV_DIR = join(STATE_DIR, "v3", "kv");
const INDEX_DIR = join(KV_DIR, "miniflare-KVNamespaceObject");

/** Every namespace's index file, newest first; the backup area is found by its keys. */
function indexFiles(): string[] {
  return readdirSync(INDEX_DIR)
    .filter((f) => f.endsWith(".sqlite"))
    .map((f) => join(INDEX_DIR, f))
    .filter(hasEntries)
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
}

/** A namespace that has never been written to has no entries table yet. */
function hasEntries(file: string): boolean {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    return db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = '_mf_entries'").get() !== undefined;
  } catch {
    return false;
  } finally {
    db.close();
  }
}

type Entry = { key: string; blob_id: string; file: string };

function entriesWithPrefix(prefix: string): Entry[] {
  const found: Entry[] = [];
  for (const file of indexFiles()) {
    const db = new DatabaseSync(file, { readOnly: true });
    try {
      db.exec("PRAGMA busy_timeout = 10000;");
      const rows = db.prepare("SELECT key, blob_id FROM _mf_entries WHERE key LIKE ? ORDER BY key").all(`${prefix}%`) as {
        key: string;
        blob_id: string;
      }[];
      for (const row of rows) found.push({ ...row, file });
    } finally {
      db.close();
    }
  }
  return found;
}

/** The names of the weekly database copies that are there, oldest first (§7.6.1). */
export function backupKeys(): string[] {
  return entriesWithPrefix("db/").map((e) => e.key);
}

/** A weekly copy as it is written out: Drizzle's field names, not the column names. */
export type BackupCopy = {
  madeAt: string;
  people: { id: string; fullName: string; story: string | null }[];
  spouseLinks: unknown[];
  photos: unknown[];
  admin: unknown[];
};

/** One weekly copy, read back as the owner would download it. */
export function readBackup(key: string): BackupCopy {
  const entry = entriesWithPrefix("db/").find((e) => e.key === key);
  if (!entry) throw new Error("No backup named " + key);
  for (const dir of readdirSync(KV_DIR)) {
    const candidate = join(KV_DIR, dir, "blobs", entry.blob_id);
    try {
      return JSON.parse(readFileSync(candidate, "utf8"));
    } catch {
      // not this namespace's value; try the next
    }
  }
  throw new Error("No stored value for " + key + " under " + KV_DIR);
}

/** Empties the backup area, so a test starts with no copies. */
export function resetBackups(): void {
  for (const file of indexFiles()) {
    const db = new DatabaseSync(file);
    try {
      db.exec("PRAGMA busy_timeout = 10000;");
      db.exec("DELETE FROM _mf_entries WHERE key LIKE 'db/%';");
    } finally {
      db.close();
    }
  }
}

