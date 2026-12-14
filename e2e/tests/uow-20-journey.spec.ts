// UOW-20 — The §6 journey in every supported browser
// Written test-first (2026-12-13) from Vision Doc v0.19 §14. Depth: exactly the ACs (owner).
//
// This one spec runs in each browser §7.3.1 and §7.3.2 name, set up in playwright.config.ts:
//   phone-safari   AC-ft-117   current Safari on a phone
//   phone-chrome   AC-ft-118   current Chrome on a phone
//   desktop-chrome AC-ft-153   current Chrome on a desktop
//   desktop-edge   AC-ft-154   current Edge on a desktop
//   desktop-safari AC-ft-155   current Safari on a desktop
// Every step is done the way the admin would do it: typing in the sign-in screen, pressing the
// buttons on the screens, and never through the API.
import { expect, test } from "@playwright/test";
import { clearSignInFailures, resetPeople } from "../fixtures/db.ts";
import { pickParent, fillName } from "../fixtures/person-form.ts";
import { signIn } from "../fixtures/session.ts";
import { treeNode } from "../fixtures/tree.ts";
import { ADMIN, FORM, SEEDED_PERSON as RAVI, TEXT, TREE_SCREEN_TESTID, anyMiddle, named } from "../fixtures/test-data.ts";

test("the whole §6 journey can be completed in this browser", async ({ page }) => {
  clearSignInFailures();
  resetPeople([RAVI]);

  // Sign in (9.2.1).
  await signIn(page, ADMIN.username, ADMIN.password);
  await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();

  // Add "Asha Rao" (Female), with Ravi as her father through the picker (3.1).
  await page.getByRole("button", { name: FORM.addPersonButton }).click();
  await fillName(page, "Asha Rao");
  await page.getByRole("radio", { name: FORM.female, exact: true }).check();
  await pickParent(page, FORM.father, RAVI.fullName);
  const saved = page.waitForResponse((r) => r.url().endsWith("/api/people") && r.request().method() === "POST");
  await page.getByRole("button", { name: FORM.save }).click();
  expect((await saved).status()).toBe(201);

  // The view centers on Asha (6.7.1), with her father beside her.
  await expect(treeNode(page, "Asha Rao")).toBeVisible();
  await expect(treeNode(page, RAVI.fullName)).toBeVisible();

  // Expand Ravi (6.3).
  const expand = treeNode(page, RAVI.fullName).getByRole("button", { name: "Expand" });
  await expand.click();
  await expect(treeNode(page, RAVI.fullName).getByRole("button", { name: "Collapse" })).toBeVisible();

  // Open "View details" for Asha (6.4), where every field and her relatives show.
  await treeNode(page, "Asha Rao").getByRole("button", { name: "View details" }).click();
  await expect(page.getByRole("heading", { name: named("Asha Rao") })).toBeVisible();
  await expect(page.getByRole("list", { name: "Relatives" })).toContainText(new RegExp(anyMiddle(RAVI.fullName)));

  // Delete Asha and confirm (5.2.1).
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(new RegExp(anyMiddle("Delete Asha Rao? This can't be undone.")));
  const deleted = page.waitForResponse((r) => r.request().method() === "DELETE" && r.url().includes("/api/people/"));
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  expect((await deleted).status()).toBe(204);

  // The view goes back to the admin's own record (6.7.2), and Asha is gone (5.2).
  await expect(treeNode(page, RAVI.fullName)).toBeVisible();
  await expect(treeNode(page, "Asha Rao")).toHaveCount(0);

  // Sign out, so the journey ends where it started (9.2.5).
  await page.getByRole("button", { name: TEXT.signOutButton }).click();
  await expect(page.getByLabel(TEXT.usernameLabel)).toBeVisible();
});
