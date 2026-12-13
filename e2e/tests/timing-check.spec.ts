// UOW-21 — The speed check (Vision Doc §7.4.2)
//
// §7.4.2 is a design target, NOT a tested rule (Owner, 2026-12-13: "no need to test speed"), so
// this spec is skipped unless it is asked for:
//
//   cd e2e && TIMING_CHECK=1 corepack pnpm exec playwright test tests/timing-check.spec.ts --project=desktop-chromium
//
// It fills the database with 5,000 people, opens the tree on one of them and prints how long
// the first view and one expand took. It fails only if a step doesn't work at all; the times
// are printed for the owner to judge against the 2-second target.
import { expect, test } from "@playwright/test";
import { clearSignInFailures, resetPeople, seedManyPeople } from "../fixtures/db.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { allNodes, treeNode } from "../fixtures/tree.ts";
import { SEEDED_PERSON } from "../fixtures/test-data.ts";

const PEOPLE = 5_000;

test.skip(process.env.TIMING_CHECK !== "1", "Set TIMING_CHECK=1 to run the §7.4.2 speed check.");

test(`the tree opens with ${PEOPLE.toLocaleString("en-US")} people`, async ({ page }) => {
  test.setTimeout(180_000);
  clearSignInFailures();
  const centerId = seedManyPeople(PEOPLE);
  await signInAsAdmin(page);

  const openedAt = Date.now();
  await page.goto(`/tree/${centerId}`);
  await expect(treeNode(page, `Person ${PEOPLE / 2}`)).toBeVisible();
  const opened = Date.now() - openedAt;

  const father = treeNode(page, `Person ${PEOPLE / 2 - 1}`);
  await expect(father).toBeVisible();
  const before = await allNodes(page).count();
  const expandedAt = Date.now();
  await father.getByRole("button", { name: "Expand" }).click();
  await expect(allNodes(page)).toHaveCount(before + 1); // his own father joins the view
  const expanded = Date.now() - expandedAt;

  console.log(`\n§7.4.2 speed check with ${PEOPLE.toLocaleString("en-US")} people:`);
  console.log(`  first view: ${opened} ms (design target: under 2,000 ms)`);
  console.log(`  one expand: ${expanded} ms`);

  // Put the normal test people back, so a later run starts clean.
  resetPeople([SEEDED_PERSON]);
});
