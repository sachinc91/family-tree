// UOW-08 — Date rules and several-rules-at-once
// Written test-first (2026-12-13) from Vision Doc v0.18 §14, before any implementation.
// Depth: exactly the ACs (owner, 2026-12-13). "It's rejected with <message> and <nothing
// saved>" is split (a / b): the message and the unchanged record can each fail alone.
//
// "Today" is the date on the admin's device (2.9.5), so the tests fix the browser's clock
// (and, for AC-ft-205, its time zone) rather than relying on the real date.
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, countPeople, resetPeople } from "../fixtures/db.ts";
import {
  createThroughApi,
  fillDate,
  openAddPerson,
  openEdit,
  pickParent,
  save,
  stored,
  updateThroughApi,
  type PartialDate,
} from "../fixtures/person-form.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { ARUN, FORM, PERSON_MESSAGES, SEEDED_PERSON as RAVI } from "../fixtures/test-data.ts";

const SEED = [RAVI, ARUN] as const;

test.beforeEach(() => {
  clearSignInFailures();
  resetPeople(SEED);
});

/** Today on the admin's device is 13/12/2026 (midday, local time). */
async function todayIs13Dec2026(page: Page) {
  await page.clock.setFixedTime(new Date(2026, 11, 13, 12, 0, 0));
}

const message = (page: Page, text: string) => page.getByText(text, { exact: true });
const full = (day: number, month: number, year: number): PartialDate => ({ year, month, day });

async function startAsha(page: Page) {
  await openAddPerson(page);
  await page.getByLabel(FORM.fullName).fill("Asha Rao");
  await page.getByRole("radio", { name: FORM.female, exact: true }).check();
}

/** "Asha Rao" (Female, born as given) is open for editing with status deceased. */
async function editDeceasedAsha(page: Page, birthDate: PartialDate) {
  await signInAsAdmin(page);
  const id = await createThroughApi(page, { fullName: "Asha Rao", gender: "FEMALE", birthDate, status: "DECEASED" });
  await openEdit(page, id, "Asha Rao", { signedIn: true });
  return id;
}

// ---------------------------------------------------------------------------
// Death after birth (2.9.1, 2.9.4.1)

test.describe("AC-ft-54 | 2.9.1 | SC-24 | negative — death before birth", () => {
  async function arrange(page: Page) {
    const id = await editDeceasedAsha(page, full(10, 1, 1980));
    await fillDate(page, FORM.deathDate, { day: 1, month: 1, year: 1979 });
    await save(page);
    return id;
  }

  test('AC-ft-54a: it is rejected with "Death date can\'t be before the birth date."', async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.deathBeforeBirth)).toBeVisible();
  });

  test("AC-ft-54b: no death date is saved", async ({ page }) => {
    const id = await arrange(page);
    await expect(message(page, PERSON_MESSAGES.deathBeforeBirth)).toBeVisible();
    expect((await stored(page, id)).deathDate).toBeNull();
  });
});

test.describe("AC-ft-55 | 2.9.1 | SC-24 | edge — death on the day of birth", () => {
  test("AC-ft-55: the death date saves", async ({ page }) => {
    const id = await editDeceasedAsha(page, full(10, 1, 1980));
    await fillDate(page, FORM.deathDate, { day: 10, month: 1, year: 1980 });
    expect((await save(page)).status()).toBe(200);
    expect((await stored(page, id)).deathDate).toEqual(full(10, 1, 1980));
  });
});

test.describe("AC-ft-62 | 2.9.4.1 | SC-24 | negative — year-only birth and a death in the same year", () => {
  async function arrange(page: Page) {
    const id = await editDeceasedAsha(page, { year: 1950, month: null, day: null });
    await fillDate(page, FORM.deathDate, { day: 2, month: 3, year: 1950 });
    await save(page);
    return id;
  }

  test("AC-ft-62a: it is rejected with the same-year message", async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.sameYearBirthDeath)).toBeVisible();
  });

  test("AC-ft-62b: no death date is saved", async ({ page }) => {
    const id = await arrange(page);
    await expect(message(page, PERSON_MESSAGES.sameYearBirthDeath)).toBeVisible();
    expect((await stored(page, id)).deathDate).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// No future dates, by the device's date (2.9.3, 2.9.5)

test.describe("AC-ft-58 | 2.9.3 | SC-24 | negative — a birth date after today", () => {
  async function arrange(page: Page) {
    await todayIs13Dec2026(page);
    await startAsha(page);
    await fillDate(page, FORM.birthDate, { day: 14, month: 12, year: 2026 });
    await save(page);
  }

  test('AC-ft-58a: it is rejected with "Birth date can\'t be in the future."', async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.futureDate("Birth"))).toBeVisible();
  });

  test("AC-ft-58b: nothing is saved", async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.futureDate("Birth"))).toBeVisible();
    expect(countPeople()).toBe(SEED.length);
  });
});

test.describe("AC-ft-59 | 2.9.3 | SC-24 | negative — a death date after today", () => {
  async function arrange(page: Page) {
    // Given today is 13/12/2026, and Gopal (deceased, born 1925) is open for editing.
    await todayIs13Dec2026(page);
    await signInAsAdmin(page);
    const id = await createThroughApi(page, {
      fullName: "Gopal Mehta",
      gender: "MALE",
      birthDate: { year: 1925, month: null, day: null },
      status: "DECEASED",
    });
    await openEdit(page, id, "Gopal Mehta", { signedIn: true });
    await fillDate(page, FORM.deathDate, { day: 14, month: 12, year: 2026 });
    await save(page);
    return id;
  }

  test('AC-ft-59a: it is rejected with "Death date can\'t be in the future."', async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.futureDate("Death"))).toBeVisible();
  });

  test("AC-ft-59b: the death date is unchanged", async ({ page }) => {
    const id = await arrange(page);
    await expect(message(page, PERSON_MESSAGES.futureDate("Death"))).toBeVisible();
    expect((await stored(page, id)).deathDate).toBeNull();
  });
});

test.describe("AC-ft-61 | 2.9.3 | SC-24 | edge — a birth date of today", () => {
  test("AC-ft-61: the record saves", async ({ page }) => {
    await todayIs13Dec2026(page);
    await startAsha(page);
    await fillDate(page, FORM.birthDate, { day: 13, month: 12, year: 2026 });
    expect((await save(page)).status()).toBe(201);
  });
});

test.describe("AC-ft-205 | 2.9.5 | SC-24 | edge — the device's date, not UTC", () => {
  test.use({ timezoneId: "Asia/Kolkata" });

  test("AC-ft-205: at 00:30 on 13/12/2026 in India (still 12/12 by UTC), a 13/12/2026 birth date saves", async ({ page }) => {
    // 13/12/2026 00:30 in India is 12/12/2026 19:00 UTC.
    await page.clock.setFixedTime(new Date(Date.UTC(2026, 11, 12, 19, 0, 0)));
    expect(await page.evaluate(() => new Date().getDate())).toBe(13);
    await startAsha(page);
    await fillDate(page, FORM.birthDate, { day: 13, month: 12, year: 2026 });
    const response = await save(page);
    expect(response.status(), await response.text()).toBe(201);
  });
});

// ---------------------------------------------------------------------------
// Several rules at once (2.10)

test.describe("AC-ft-141 | 2.10 | SC-35 | negative — a father who is both too young and Female", () => {
  async function arrange(page: Page) {
    // Given Arun is born 10/01/1980 and "Rohan Mehta" (Female) is born 01/01/2010.
    await signInAsAdmin(page);
    await updateThroughApi(page, ARUN.id, { birthDate: full(10, 1, 1980) });
    await createThroughApi(page, { fullName: "Rohan Mehta", gender: "FEMALE", birthDate: full(1, 1, 2010) });
    await openEdit(page, ARUN.id, ARUN.fullName, { signedIn: true });
    await pickParent(page, FORM.father, "Rohan Mehta");
    await save(page);
  }

  test("AC-ft-141a: nothing is saved", async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.fatherMale)).toBeVisible();
    expect((await stored(page, ARUN.id)).father).toBeNull();
  });

  test('AC-ft-141b: both "A parent must be born before their child." and "A father must be Male." are shown', async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.parentBornBefore)).toBeVisible();
    await expect(message(page, PERSON_MESSAGES.fatherMale)).toBeVisible();
  });
});
