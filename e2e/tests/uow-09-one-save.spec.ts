// UOW-09 — One Save and concurrent edits
// Written test-first (2026-12-13) from Vision Doc v0.18 §14, before any implementation.
// Depth: exactly the ACs (owner, 2026-12-13). A Then with independent outcomes is split.
//
// "Chrome on a desktop" and "Safari on a phone" are two separate browsers signed in at
// once: here two browser contexts, one with a phone's screen (this suite runs Chromium;
// other browsers are UOW-20).
//
// AC-ft-178's new father has a birth date. §11 sends a new relative as {fullName, gender};
// the build adds an optional birth date to it (flagged in the UOW-09 report).
import { devices, expect, test, type Browser, type Page } from "@playwright/test";
import { clearSignInFailures, resetPeople } from "../fixtures/db.ts";
import {
  addSpouse,
  createThroughApi,
  openEdit,
  parentField,
  save,
  searchNames,
  spouseEntry,
  stored,
  updateThroughApi,
  type PartialDate,
} from "../fixtures/person-form.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { ARUN, FORM, PERSON_MESSAGES, SEEDED_PERSON as RAVI } from "../fixtures/test-data.ts";

test.beforeEach(() => {
  clearSignInFailures();
  resetPeople([RAVI, ARUN]);
});

const message = (page: Page, text: string) => page.getByText(text, { exact: true });
const full = (day: number, month: number, year: number): PartialDate => ({ year, month, day });

const ARUN_CONTACT_BEFORE = "9800000001";
const CHROME_ADDRESS = "7 Hill Road, Nashik";

/**
 * AC-ft-143's Given and When: Arun's record is open in Chrome; Safari then changes his
 * contact number and saves; Chrome then changes his home address and saves.
 */
async function bothBrowsersEdit(chrome: Page, browser: Browser) {
  await signInAsAdmin(chrome);
  await updateThroughApi(chrome, ARUN.id, { contactNumber: ARUN_CONTACT_BEFORE });
  await openEdit(chrome, ARUN.id, ARUN.fullName, { signedIn: true });

  const { defaultBrowserType: _ignored, ...phone } = devices["iPhone 15"];
  const safariContext = await browser.newContext(phone);
  const safari = await safariContext.newPage();
  await openEdit(safari, ARUN.id, ARUN.fullName);
  await safari.getByLabel(FORM.contactNumber, { exact: true }).fill("9800000003");
  expect((await save(safari)).status()).toBe(200);
  await safariContext.close();

  await chrome.getByLabel(FORM.homeAddress).fill(CHROME_ADDRESS);
  await save(chrome);
  await expect(message(chrome, PERSON_MESSAGES.changedElsewhere)).toBeVisible();
}

const conflict = (page: Page) => page.getByRole("dialog");

test.describe("AC-ft-143 | 4.2 | SC-10 | negative — saving after another device changed the person", () => {
  test("AC-ft-143a: the changed-elsewhere message is shown with the newer version", async ({ page, browser }) => {
    await bothBrowsersEdit(page, browser);
    await expect(conflict(page).getByText(PERSON_MESSAGES.changedElsewhere, { exact: true })).toBeVisible();
    await expect(conflict(page).getByText("9800000003")).toBeVisible();
  });

  test('AC-ft-143b: the buttons "Overwrite with my changes" and "Discard my changes" are shown', async ({ page, browser }) => {
    await bothBrowsersEdit(page, browser);
    await expect(conflict(page).getByRole("button", { name: FORM.overwrite })).toBeVisible();
    await expect(conflict(page).getByRole("button", { name: FORM.discard })).toBeVisible();
  });

  test("AC-ft-143c: nothing is saved yet", async ({ page, browser }) => {
    await bothBrowsersEdit(page, browser);
    const arun = await stored(page, ARUN.id);
    expect(arun.homeAddress).toBeNull();
    expect(arun.contactNumber).toBe("9800000003");
  });
});

test.describe("AC-ft-144 | 4.2 | SC-10 | happy — Overwrite with my changes", () => {
  test("AC-ft-144: the saved record is the Chrome version: new address, contact number as before", async ({ page, browser }) => {
    await bothBrowsersEdit(page, browser);
    const saved = page.waitForResponse((r) => r.url().endsWith(`/api/people/${ARUN.id}`) && r.request().method() === "PUT");
    await conflict(page).getByRole("button", { name: FORM.overwrite }).click();
    expect((await saved).status()).toBe(200);
    const arun = await stored(page, ARUN.id);
    expect(arun.homeAddress).toBe(CHROME_ADDRESS);
    expect(arun.contactNumber).toBe(ARUN_CONTACT_BEFORE);
  });
});

test.describe("AC-ft-145 | 4.2 | SC-10 | happy — Discard my changes", () => {
  test("AC-ft-145: the saved record is the Safari version; the Chrome address isn't saved", async ({ page, browser }) => {
    await bothBrowsersEdit(page, browser);
    await conflict(page).getByRole("button", { name: FORM.discard }).click();
    await expect(conflict(page)).toHaveCount(0);
    const arun = await stored(page, ARUN.id);
    expect(arun.contactNumber).toBe("9800000003");
    expect(arun.homeAddress).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// One Save covers everything (1.11.1, 1.11.2) and Cancel (1.11.4)

test.describe("AC-ft-177 | 1.11.1 | SC-40 | negative — one blocked rule blocks the whole save", () => {
  async function arrange(page: Page) {
    // Given Arun's record is open; his contact number is changed to "9800000005", and Priya
    // is being added as his spouse with marriage date 14/12/2026 (today is 13/12/2026).
    await page.clock.setFixedTime(new Date(2026, 11, 13, 12, 0, 0));
    await signInAsAdmin(page);
    await createThroughApi(page, { fullName: "Priya Shah", gender: "FEMALE" });
    await openEdit(page, ARUN.id, ARUN.fullName, { signedIn: true });
    await page.getByLabel(FORM.contactNumber, { exact: true }).fill("9800000005");
    await addSpouse(page, "Priya Shah", { status: "CURRENT", marriageDate: { day: 14, month: 12, year: 2026 } });
    await save(page);
    await expect(message(page, PERSON_MESSAGES.futureDate("Marriage"))).toBeVisible();
  }

  test("AC-ft-177a: nothing is saved: the contact number is unchanged and Priya isn't his spouse", async ({ page }) => {
    await arrange(page);
    const arun = await stored(page, ARUN.id);
    expect(arun.contactNumber).toBeNull();
    expect(arun.spouses).toEqual([]);
  });

  test('AC-ft-177b: "Marriage date can\'t be in the future." is shown', async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.futureDate("Marriage"))).toBeVisible();
  });

  test('AC-ft-177c: "9800000005" and the spouse entry are still on the form', async ({ page }) => {
    await arrange(page);
    await expect(page.getByLabel(FORM.contactNumber, { exact: true })).toHaveValue("9800000005");
    await expect(spouseEntry(page, "Priya Shah")).toBeVisible();
  });
});

test.describe("AC-ft-178 | 1.11.2 | SC-40 | negative — a new father isn't created when the save is blocked", () => {
  async function arrange(page: Page) {
    // Given Arun (born 10/01/1980) has no father, and no one named "Suresh Mehta" exists;
    // on Arun's form a new father "Suresh Mehta" (Male, born 01/01/1990) is being created.
    await signInAsAdmin(page);
    await updateThroughApi(page, ARUN.id, { birthDate: full(10, 1, 1980) });
    expect(await searchNames(page, "Suresh Mehta")).toEqual([]);
    await openEdit(page, ARUN.id, ARUN.fullName, { signedIn: true });
    const father = parentField(page, FORM.father);
    await father.getByRole("button", { name: FORM.createNewPerson }).click();
    await father.getByLabel(FORM.newPersonFirstName).fill("Suresh");
    await father.getByLabel(FORM.newPersonLastName).fill("Mehta");
    await father.getByRole("radiogroup", { name: FORM.newPersonGender }).getByRole("radio", { name: FORM.male, exact: true }).check();
    const born = father.getByRole("group", { name: FORM.newPersonBirthDate });
    await born.getByLabel(FORM.day).fill("1");
    await born.getByLabel(FORM.month).fill("1");
    await born.getByLabel(FORM.year).fill("1990");
    // When the admin saves.
    await save(page);
  }

  test('AC-ft-178a: it is rejected with "A parent must be born before their child."', async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.parentBornBefore)).toBeVisible();
  });

  test("AC-ft-178b: Arun still has no father", async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.parentBornBefore)).toBeVisible();
    expect((await stored(page, ARUN.id)).father).toBeNull();
  });

  test('AC-ft-178c: a search for "Suresh Mehta" finds no one', async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.parentBornBefore)).toBeVisible();
    expect(await searchNames(page, "Suresh Mehta")).toEqual([]);
  });
});

test.describe("AC-ft-179 | 1.11.4 | SC-40 | negative — Cancel", () => {
  test("AC-ft-179: after changing the address and choosing Cancel, the saved address is unchanged", async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.homeAddress).fill("12 MG Road, Pune");
    await page.getByRole("button", { name: FORM.cancel }).click();
    await expect(page.getByRole("button", { name: FORM.save })).toHaveCount(0);
    expect((await stored(page, ARUN.id)).homeAddress).toBeNull();
  });
});
