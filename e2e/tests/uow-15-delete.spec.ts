// UOW-15 — Delete a person
// Written test-first (2026-12-13) from Vision Doc v0.18 §14. Depth: exactly the ACs (owner).
//
// Also finishes earlier partial coverage: AC-ft-67 and AC-ft-202 (deleted people aren't
// offered by the picker), AC-ft-80 (search), AC-ft-105 (View details) and the Kiran form of
// AC-ft-195 (a delete sent by another website).
//
// Partial coverage, finished by a later unit:
// - AC-ft-175 and the "deleting your own record" case (AC-ft-146) need the own record (UOW-16).
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, countPeople, countSpouseLinksOf, readPersonRow, resetPeople } from "../fixtures/db.ts";
import { createThroughApi, openEdit, parentField, searchNames, setSpousesThroughApi, stored, updateThroughApi } from "../fixtures/person-form.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { allNodes, openTreeOn, treeNode } from "../fixtures/tree.ts";
import { ARUN, FORM, SEEDED_PERSON as RAVI, SITA, named, plain } from "../fixtures/test-data.ts";

const KIRAN_PROMPT = "Delete Kiran Mehta? This can't be undone. Kiran Mehta and all of their family links will be removed from the tree."; // 5.2.1

test.beforeEach(async ({ page }) => {
  clearSignInFailures();
  resetPeople([RAVI, ARUN, SITA]);
  await signInAsAdmin(page);
});

/** Kiran is Ravi's son, a brother of Arun, and has a spouse, so he has links to lose. */
async function kiranExists(page: Page) {
  await updateThroughApi(page, ARUN.id, { father: { id: RAVI.id, fullName: RAVI.fullName } });
  const kiran = await createThroughApi(page, { fullName: "Kiran Mehta", gender: "MALE", father: { id: RAVI.id } });
  await setSpousesThroughApi(page, kiran, [{ id: SITA.id, status: "CURRENT" }]);
  return kiran;
}

/** "The admin chooses delete on Kiran": his record's Delete button. */
async function chooseDelete(page: Page, id: string) {
  await page.goto(`/people/${id}`);
  await expect(page.getByRole("heading", { name: named("Kiran Mehta") })).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
}

async function confirmDelete(page: Page, id: string) {
  await chooseDelete(page, id);
  const answered = page.waitForResponse((r) => r.request().method() === "DELETE" && r.url().includes(`/api/people/${id}`));
  await page.getByRole("dialog").getByLabel("Who is your favourite hero?").fill("shaktiman");
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  expect((await answered).status()).toBe(204);
}

test.describe("AC-ft-76 | 5.2.1 | SC-11 | happy — the confirmation", () => {
  test("AC-ft-76a: the message is exactly the 5.2.1 text", async ({ page }) => {
    const kiran = await kiranExists(page);
    await chooseDelete(page, kiran);
    await expect(page.getByRole("dialog").getByText(named(KIRAN_PROMPT))).toBeVisible();
  });

  test('AC-ft-76b: the buttons are "Delete" and "Cancel"', async ({ page }) => {
    const kiran = await kiranExists(page);
    await chooseDelete(page, kiran);
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("button", { name: "Delete", exact: true })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Cancel", exact: true })).toBeVisible();
  });
});

test.describe("AC-ft-77 | 5.2.1 | SC-11 | negative — Cancel", () => {
  test("AC-ft-77: nothing is deleted, and Kiran and his links are still there", async ({ page }) => {
    const kiran = await kiranExists(page);
    await chooseDelete(page, kiran);
    await page.getByRole("dialog").getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(readPersonRow(kiran)?.deleted_at).toBeNull();
    expect(countSpouseLinksOf(kiran)).toBe(1);
    expect((await searchNames(page, "Kiran Mehta")).filter((n) => n === "Kiran Mehta")).toEqual(["Kiran Mehta"]);
  });
});

test.describe("AC-ft-78 | 5.2.1 | SC-11 | negative — closing without choosing", () => {
  test("AC-ft-78: closing the message deletes nothing", async ({ page }) => {
    const kiran = await kiranExists(page);
    await chooseDelete(page, kiran);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(readPersonRow(kiran)?.deleted_at).toBeNull();
    expect((await searchNames(page, "Kiran Mehta")).filter((n) => n === "Kiran Mehta")).toEqual(["Kiran Mehta"]);
  });
});

test.describe("AC-ft-79 | 5.3 | SC-11 | negative — gone from the tree", () => {
  test("AC-ft-79: after deleting Kiran, expanding Ravi doesn't show him", async ({ page }) => {
    const kiran = await kiranExists(page);
    await confirmDelete(page, kiran);
    await openTreeOn(page, ARUN.id);
    await treeNode(page, RAVI.fullName).getByRole("button", { name: "Expand", exact: true }).click();
    await expect(treeNode(page, "Sita Mehta")).toHaveCount(0); // let Ravi's expansion finish: he has no other relatives
    await expect(treeNode(page, "Kiran Mehta")).toHaveCount(0);
    await expect(allNodes(page)).toHaveCount(2); // Arun and Ravi
  });
});

test.describe("AC-ft-80 | 5.3, 8.1 | SC-11 | negative — gone from search", () => {
  test('AC-ft-80: searching "Kiran Mehta" returns no one', async ({ page }) => {
    const kiran = await kiranExists(page);
    await confirmDelete(page, kiran);
    expect(await searchNames(page, "Kiran Mehta")).toEqual([]);
  });
});

test.describe("AC-ft-67 | 3.1, 5.3 | SC-11 | negative — gone from the picker", () => {
  test("AC-ft-67: Kiran isn't offered when setting Arun's father", async ({ page }) => {
    const kiran = await kiranExists(page);
    await updateThroughApi(page, ARUN.id, { father: null });
    await confirmDelete(page, kiran);
    await openEdit(page, ARUN.id, ARUN.fullName, { signedIn: true });
    const field = parentField(page, "Father");
    await field.getByLabel(FORM.pickerSearch).fill("Kir");
    await expect(field.getByText("No people found.", { exact: true })).toBeVisible();
  });
});

test.describe("AC-ft-202 | 3.7, 8.2 | SC-9 | edge — deleted people are never offered", () => {
  test('AC-ft-202: typing "  RAV " offers Ravi Mehta; Kiran is never offered', async ({ page }) => {
    const kiran = await kiranExists(page);
    await confirmDelete(page, kiran);
    await openEdit(page, ARUN.id, ARUN.fullName, { signedIn: true });
    await updateThroughApi(page, ARUN.id, { father: null });
    await page.reload();
    const field = parentField(page, "Father");
    await field.getByLabel(FORM.pickerSearch).fill("  RAV ");
    await expect(field.getByRole("list", { name: "People found" }).getByRole("listitem")).toHaveCount(1);
    await field.getByLabel(FORM.pickerSearch).fill("Kiran");
    await expect(field.getByText("No people found.", { exact: true })).toBeVisible();
  });
});

test.describe("AC-ft-82 | 5.2 | SC-11 | negative — no way to undo", () => {
  test("AC-ft-82: no screen offers a restore or undo for Kiran", async ({ page }) => {
    const kiran = await kiranExists(page);
    await confirmDelete(page, kiran);
    const restore = /restore|undo|recover|bring back/i;
    // His own address is gone, so it can't be opened to find one.
    await page.goto(`/people/${kiran}`);
    await expect(page.getByText("This person no longer exists.", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: restore })).toHaveCount(0);
    await expect(page.getByRole("link", { name: restore })).toHaveCount(0);
    // The tree and the form don't offer one either.
    await openTreeOn(page, RAVI.id);
    await expect(page.getByRole("button", { name: restore })).toHaveCount(0);
    await page.goto("/people/new");
    await expect(page.getByRole("button", { name: restore })).toHaveCount(0);
  });
});

test.describe("AC-ft-83 | 5.2.2 | — | happy — kept, not erased", () => {
  test("AC-ft-83: Kiran's record and links are still in the database", async ({ page }) => {
    const kiran = await kiranExists(page);
    await confirmDelete(page, kiran);
    const row = readPersonRow(kiran);
    expect(row?.full_name).toBe("Kiran Ravi Mehta");
    expect(row?.father_id).toBe(RAVI.id);
    expect(row?.deleted_at).not.toBeNull();
    expect(countSpouseLinksOf(kiran)).toBe(1);
  });
});

test.describe("AC-ft-84 | 5.4 | SC-11 | end-to-end — a child's father becomes unknown", () => {
  test("AC-ft-84: Rohan's father is unknown after Kiran is deleted", async ({ page }) => {
    const kiran = await kiranExists(page);
    const rohan = await createThroughApi(page, { fullName: "Rohan Mehta", gender: "MALE", birthDate: { year: 2012, month: null, day: null }, father: { id: kiran } });
    await confirmDelete(page, kiran);
    await page.goto(`/people/${rohan}`);
    await expect(page.getByRole("heading", { name: named("Rohan Mehta") })).toBeVisible();
    const listed = await page.getByRole("list", { name: "Relatives" }).count();
    if (listed > 0) {
      const items = await page.getByRole("list", { name: "Relatives" }).getByRole("listitem").allTextContents();
      expect(items.some((t) => t.startsWith("Father"))).toBe(false);
    }
    expect((await stored(page, rohan)).father).toBeNull();
  });
});

test.describe("AC-ft-85 | 5.4, 2.5 | SC-11 | end-to-end — a sibling through the deleted parent disappears", () => {
  test("AC-ft-85: Tara is no longer shown as Rohan's sibling", async ({ page }) => {
    const kiran = await kiranExists(page);
    const rohan = await createThroughApi(page, { fullName: "Rohan Mehta", gender: "MALE", father: { id: kiran } });
    await createThroughApi(page, { fullName: "Tara Mehta", gender: "FEMALE", father: { id: kiran } });
    await openTreeOn(page, rohan);
    await expect(treeNode(page, "Tara Mehta")).toHaveCount(1); // Given: shown as his sibling

    await confirmDelete(page, kiran);
    await openTreeOn(page, rohan);
    await expect(treeNode(page, "Rohan Mehta")).toHaveCount(1);
    await expect(treeNode(page, "Tara Mehta")).toHaveCount(0);
  });
});

test.describe("AC-ft-105 | 6.6.4, 5.4 | SC-33 | negative — not listed on a relative's record", () => {
  test("AC-ft-105: Kiran isn't listed on Arun's View details", async ({ page }) => {
    const kiran = await kiranExists(page);
    await confirmDelete(page, kiran);
    await page.goto(`/people/${ARUN.id}`);
    await expect(page.getByRole("heading", { name: named(ARUN.fullName) })).toBeVisible();
    const items = (await page.getByRole("list", { name: "Relatives" }).getByRole("listitem").allTextContents()).map(plain);
    expect(items.join("|")).not.toContain("Kiran");
    expect(items).toContain("Father: Ravi Mehta");
  });
});

test.describe("AC-ft-195 | §7.1.1 | SC-16 | security — a delete sent by another website", () => {
  test("AC-ft-195: the request is refused, and Kiran is still in the tree", async ({ page }) => {
    const kiran = await kiranExists(page);
    const fromElsewhere = await page.request.delete(`/api/people/${kiran}`, { headers: { Origin: "https://another-site.example" } });
    expect(fromElsewhere.ok(), `status ${fromElsewhere.status()}`).toBe(false);
    expect(readPersonRow(kiran)?.deleted_at).toBeNull();
    await openTreeOn(page, RAVI.id);
    await expect(treeNode(page, "Kiran Mehta")).toHaveCount(1);
  });
});

test.describe("5.2.3 | the security question", () => {
  test("a wrong or missing answer deletes nothing, on the screen or through the API", async ({ page }) => {
    const before = countPeople();
    await page.goto(`/people/${ARUN.id}`);
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Who is your favourite hero?").fill("someone else");
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();

    await expect(dialog.getByRole("alert")).toHaveText("That answer is not right. Nothing was deleted.");
    expect((await page.request.delete(`/api/people/${ARUN.id}`)).status()).toBe(403);
    expect(readPersonRow(ARUN.id)!.deleted_at).toBeNull();

    await dialog.getByLabel("Who is your favourite hero?").fill("  Shaktiman ");
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    expect(readPersonRow(ARUN.id)!.deleted_at).not.toBeNull();
    expect(countPeople()).toBe(before);
  });
});
