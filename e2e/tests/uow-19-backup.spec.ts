// UOW-19 — Weekly backups
// Written test-first (2026-12-13) from Vision Doc v0.18 §14. Depth: exactly the ACs (owner).
//
// How many copies are kept over weeks and months is checked in apps/api/test/uow-19.backup
// (AC-ft-170), because it depends on time passing rather than on the screens.
//
// NOT covered, by the owner's decision (2026-12-13): AC-ft-185, a photo copied into the backup
// area. R2 asks for a card, and copying photos into Workers KV would store every photo twice
// inside the same free 1 GB, so they chose "Database only, weekly" with photos covered by the
// monthly download (§7.6.2). §7.6.1 still says photos are copied weekly and needs their edit.
import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { backupKeys, readBackup, resetBackups } from "../fixtures/backups.ts";
import { clearSignInFailures, emptyDatabase, readOwnPersonId, resetPeople, runSql } from "../fixtures/db.ts";
import { createThroughApi, setSpousesThroughApi, stored, updateThroughApi } from "../fixtures/person-form.ts";
import { signIn, signInAsAdmin } from "../fixtures/session.ts";
import { treeNode } from "../fixtures/tree.ts";
import { ADMIN, ARUN, SEEDED_PERSON as RAVI, SITA } from "../fixtures/test-data.ts";

const REPO = join(import.meta.dirname, "..", "..");

/** The weekly job, run the way the cron trigger runs it (§7.6.1). */
async function runWeeklyBackup(page: { request: { get: (url: string) => Promise<{ status: () => number }> } }) {
  const response = await page.request.get("http://127.0.0.1:8787/cdn-cgi/handler/scheduled?cron=0+3+*+*+0");
  expect(response.status()).toBe(200);
}

test.beforeEach(async ({ page }) => {
  clearSignInFailures();
  resetBackups();
  resetPeople([RAVI, ARUN, SITA]);
  await signInAsAdmin(page);
});

test("AC-ft-169: a database copy made within the last 7 days is in the backup area", async ({ page }) => {
  const before = Date.now();
  await runWeeklyBackup(page);
  const keys = backupKeys();
  expect(keys).toHaveLength(1);
  const copy = readBackup(keys[0]!);
  const madeAt = new Date(copy.madeAt).getTime();
  expect(madeAt).toBeGreaterThanOrEqual(before - 60_000);
  expect(Date.now() - madeAt).toBeLessThan(7 * 24 * 60 * 60 * 1000);
  expect(copy.people.map((p) => p.fullName).sort()).toEqual([ARUN.fullName, RAVI.fullName, SITA.fullName].sort());
});

test("AC-ft-171: the backup loads into an empty database and gives the same tree back", async ({ page }) => {
  // The tree holds Ravi, Sita, Arun, Meera and Kiran, with their links and stories.
  await updateThroughApi(page, ARUN.id, { father: { id: RAVI.id, fullName: RAVI.fullName }, story: "He planted the mango tree." });
  const meera = await createThroughApi(page, { fullName: "Meera Mehta", gender: "FEMALE" });
  const kiran = await createThroughApi(page, { fullName: "Kiran Mehta", gender: "MALE", father: { id: ARUN.id } });
  await setSpousesThroughApi(page, ARUN.id, [{ id: meera, status: "CURRENT" }]);
  const ownBefore = readOwnPersonId();

  await runWeeklyBackup(page);
  const [key] = backupKeys();
  const copy = readBackup(key!);

  // The owner downloads the copy and turns it into SQL (docs/restore-backup.md).
  const folder = mkdtempSync(join(tmpdir(), "family-tree-restore-"));
  const downloaded = join(folder, "backup.json");
  writeFileSync(downloaded, JSON.stringify(copy));
  const sql = execFileSync("node", [join(REPO, "tools", "restore-backup", "src", "index.ts"), downloaded], { encoding: "utf8" });

  // ...and loads it into an empty database.
  emptyDatabase();
  runSql(sql);

  // Signing in shows the same people, links and stories.
  await signIn(page, ADMIN.username, ADMIN.password);
  expect(readOwnPersonId()).toBe(ownBefore);
  await page.goto(`/tree/${ARUN.id}`);
  for (const name of [RAVI.fullName, ARUN.fullName, "Meera Mehta", "Kiran Mehta"]) {
    await expect(treeNode(page, name)).toBeVisible();
  }
  const arun = await stored(page, ARUN.id);
  expect(arun.story).toBe("He planted the mango tree.");
  expect(arun.father?.id).toBe(RAVI.id);
  expect(arun.spouses.map((s) => s.person.id)).toEqual([meera]);
  expect((await stored(page, kiran)).father?.id).toBe(ARUN.id);
});
