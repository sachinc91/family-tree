// UOW-14 — Existing-person picker and same names
// Written test-first (2026-12-13) from Vision Doc v0.18 §14. Depth: exactly the ACs (owner).
//
// Partial coverage, finished by a later unit:
// - AC-ft-67 and the "never offered" half of AC-ft-202 need Delete (UOW-15); here the
//   picker is checked to offer the right people, and UOW-15 adds the deleted ones.
// "Today" is the date on the admin's device (2.9.5), so the age test fixes the clock.
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, countPeople, resetPeople } from "../fixtures/db.ts";
import { createThroughApi, fillDate, openAddPerson, openEdit, parentField, save, searchNames, updateThroughApi } from "../fixtures/person-form.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { ARUN, FORM, SEEDED_PERSON as RAVI } from "../fixtures/test-data.ts";

test.beforeEach(async ({ page }) => {
  clearSignInFailures();
  resetPeople([RAVI, ARUN]);
  await signInAsAdmin(page);
});

/** The picker's results under Father, once they have loaded. */
async function typeInFatherPicker(page: Page, text: string) {
  const field = parentField(page, "Father");
  await field.getByLabel(FORM.pickerSearch).fill(text);
  await expect(field.getByRole("list", { name: "People found" }).or(field.getByText("No people found.", { exact: true }))).toBeVisible();
  return field.getByRole("list", { name: "People found" }).getByRole("listitem");
}

test.describe("AC-ft-200 | 3.6 | SC-9 | happy — the same name is allowed", () => {
  test("AC-ft-200: a second Ravi Mehta saves with no warning, and a search lists two", async ({ page }) => {
    await updateThroughApi(page, RAVI.id, { birthDate: { year: 1950, month: 5, day: 5 } });
    const dialogs: string[] = [];
    page.on("dialog", (d) => {
      dialogs.push(d.message());
      void d.dismiss();
    });
    await openAddPerson(page, { signedIn: true });
    await page.getByLabel(FORM.fullName).fill("Ravi Mehta");
    await page.getByRole("radio", { name: "Male", exact: true }).check();
    await fillDate(page, "Birth date", { year: 2015 });

    const response = await save(page);

    expect(response.status()).toBe(201);
    expect(dialogs).toEqual([]);
    await expect(page.getByRole("alert")).toHaveCount(0);
    expect(await searchNames(page, "Ravi Mehta")).toEqual(["Ravi Mehta", "Ravi Mehta"]);
    expect(countPeople()).toBe(3);
  });
});

test.describe("AC-ft-201 | 3.7 | SC-9 | happy — people with the same name can be told apart", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 11, 13, 12, 0, 0)); // today is 13/12/2026
    await updateThroughApi(page, RAVI.id, { birthDate: { year: 1950, month: 5, day: 5 } });
    await createThroughApi(page, {
      fullName: "Ravi Mehta",
      gender: "MALE",
      status: "DECEASED",
      birthDate: { year: 1902, month: null, day: null },
      deathDate: { year: 1970, month: null, day: null },
    });
    await openEdit(page, ARUN.id, ARUN.fullName, { signedIn: true });
  });

  test('AC-ft-201a: typing "Ravi" lists both', async ({ page }) => {
    const entries = await typeInFatherPicker(page, "Ravi");
    await expect(entries).toHaveCount(2);
  });

  test('AC-ft-201b: one shows "Age 76" and the other "1902 – 1970"', async ({ page }) => {
    const entries = await typeInFatherPicker(page, "Ravi");
    await expect(entries).toHaveCount(2);
    expect((await entries.getByTestId("picker-line").allTextContents()).sort()).toEqual(["1902 – 1970", "Age 76"]);
  });

  test("AC-ft-201c: each shows its photo or avatar", async ({ page }) => {
    const entries = await typeInFatherPicker(page, "Ravi");
    await expect(entries).toHaveCount(2);
    for (const entry of await entries.all()) await expect(entry.locator("svg")).toHaveCount(1);
  });
});

test.describe("AC-ft-202 | 3.7, 8.2 | SC-9 | edge — spaces around the text are ignored", () => {
  test('AC-ft-202: typing "  RAV " offers Ravi Mehta', async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName, { signedIn: true });
    const entries = await typeInFatherPicker(page, "  RAV ");
    await expect(entries).toHaveCount(1);
    await expect(entries.first()).toContainText("Ravi Mehta");
  });
});
