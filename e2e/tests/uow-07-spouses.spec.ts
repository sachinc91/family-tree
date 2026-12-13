// UOW-07 — Spouse links and spouse rules
// Written test-first (2026-12-13) from Vision Doc v0.18 §14, before any implementation.
// Depth: exactly the ACs (owner, 2026-12-13). "It's rejected with <message> and no spouse
// link is saved" is split (a / b): the message and the unchanged links can each fail alone.
//
// Partial coverage, by design of the unit order: "View details" and "X's record shows" are
// UOW-12, and the search screen is UOW-13. Here they are checked through the saved record
// (§11 GET /api/people/{id}) and the search API.
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, resetPeople } from "../fixtures/db.ts";
import {
  addSpouse,
  createThroughApi,
  openEdit,
  pickParent,
  save,
  searchNames,
  setSpouse,
  setSpousesThroughApi,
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

const NEHA = "Neha Mehta";
const PRIYA = "Priya Shah";
const MEERA = "Meera Mehta";
const VIKRAM = "Vikram Rao";

const year = (y: number): PartialDate => ({ year: y, month: null, day: null });
const full = (day: number, month: number, y: number): PartialDate => ({ year: y, month, day });

const message = (page: Page, text: string) => page.getByText(text, { exact: true });
const spousesOf = async (page: Page, id: string) => (await stored(page, id)).spouses;

async function person(page: Page, fullName: string, gender: "MALE" | "FEMALE", extra: Record<string, unknown> = {}) {
  return createThroughApi(page, { fullName, gender, ...extra });
}

async function editArun(page: Page) {
  await openEdit(page, ARUN.id, ARUN.fullName, { signedIn: true });
}

// ---------------------------------------------------------------------------
// Several spouses, statuses, marriage dates (2.6, 2.6.1, 2.6.2)

test.describe("AC-ft-40 | 2.6 | SC-6 | happy — two spouses with different statuses (partial: View details is UOW-12)", () => {
  test("AC-ft-40: both spouses are on Arun's record, Priya divorced and Neha current", async ({ page }) => {
    await signInAsAdmin(page);
    const priya = await person(page, PRIYA, "FEMALE");
    const neha = await person(page, NEHA, "FEMALE");
    await setSpousesThroughApi(page, ARUN.id, [
      { id: priya, status: "DIVORCED" },
      { id: neha, status: "CURRENT" },
    ]);
    const spouses = await spousesOf(page, ARUN.id);
    expect(spouses.map((s) => [s.person.fullName, s.status]).sort()).toEqual([
      [NEHA, "CURRENT"],
      [PRIYA, "DIVORCED"],
    ]);
    await editArun(page);
    await expect(spouseEntry(page, PRIYA).getByRole("radio", { name: FORM.divorced, exact: true })).toBeChecked();
    await expect(spouseEntry(page, NEHA).getByRole("radio", { name: FORM.current, exact: true })).toBeChecked();
  });
});

test.describe("AC-ft-41 | 2.6 | SC-6 | edge — a spouse with no marriage date", () => {
  test("AC-ft-41: the spouse link saves with no marriage date", async ({ page }) => {
    await signInAsAdmin(page);
    const neha = await person(page, NEHA, "FEMALE");
    await editArun(page);
    await addSpouse(page, NEHA, { status: "CURRENT" });
    expect((await save(page)).status()).toBe(200);
    expect(await spousesOf(page, ARUN.id)).toEqual([{ person: { id: neha, fullName: NEHA }, status: "CURRENT", marriageDate: null }]);
  });
});

test.describe("AC-ft-42 | 2.6.1 | SC-6 | edge — a second current spouse", () => {
  test("AC-ft-42: the save succeeds and both Neha and Priya are Arun's current spouses", async ({ page }) => {
    await signInAsAdmin(page);
    const neha = await person(page, NEHA, "FEMALE");
    await person(page, PRIYA, "FEMALE");
    await setSpousesThroughApi(page, ARUN.id, [{ id: neha, status: "CURRENT" }]);
    await editArun(page);
    await addSpouse(page, PRIYA, { status: "CURRENT" });
    expect((await save(page)).status()).toBe(200);
    const spouses = await spousesOf(page, ARUN.id);
    expect(spouses.map((s) => [s.person.fullName, s.status]).sort()).toEqual([
      [NEHA, "CURRENT"],
      [PRIYA, "CURRENT"],
    ]);
  });
});

test.describe("AC-ft-137 | 2.6.2 | SC-6 | happy — the link shows on both records (partial: View details is UOW-12)", () => {
  test("AC-ft-137: Priya's record shows Arun as her spouse, current, married 01/03/2005", async ({ page }) => {
    await signInAsAdmin(page);
    const priya = await person(page, PRIYA, "FEMALE");
    await editArun(page);
    await addSpouse(page, PRIYA, { status: "CURRENT", marriageDate: { day: 1, month: 3, year: 2005 } });
    expect((await save(page)).status()).toBe(200);
    expect(await spousesOf(page, priya)).toEqual([
      { person: { id: ARUN.id, fullName: ARUN.fullName }, status: "CURRENT", marriageDate: full(1, 3, 2005) },
    ]);
  });
});

test.describe("AC-ft-138 | 2.6.2 | SC-6 | happy — changing the status from the other spouse's record", () => {
  test("AC-ft-138: after Neha's record sets divorced, Arun's record shows Neha divorced", async ({ page }) => {
    await signInAsAdmin(page);
    const neha = await person(page, NEHA, "FEMALE");
    await setSpousesThroughApi(page, ARUN.id, [{ id: neha, status: "CURRENT" }]);
    await openEdit(page, neha, NEHA, { signedIn: true });
    await setSpouse(spouseEntry(page, ARUN.fullName), { status: "DIVORCED" });
    expect((await save(page)).status()).toBe(200);
    const spouses = await spousesOf(page, ARUN.id);
    expect(spouses.map((s) => [s.person.fullName, s.status])).toEqual([[NEHA, "DIVORCED"]]);
  });
});

test.describe("AC-ft-139 | 2.6.2 | SC-6 | edge — widowed while both are alive", () => {
  test("AC-ft-139: the status saves as widowed; neither spouse's alive/deceased status changes", async ({ page }) => {
    await signInAsAdmin(page);
    const neha = await person(page, NEHA, "FEMALE");
    await setSpousesThroughApi(page, ARUN.id, [{ id: neha, status: "CURRENT" }]);
    await editArun(page);
    await setSpouse(spouseEntry(page, NEHA), { status: "WIDOWED" });
    expect((await save(page)).status()).toBe(200);
    expect((await spousesOf(page, ARUN.id))[0]?.status).toBe("WIDOWED");
    expect((await stored(page, ARUN.id)).status).toBe("ALIVE");
    expect((await stored(page, neha)).status).toBe("ALIVE");
  });
});

// ---------------------------------------------------------------------------
// One link per couple (2.6.3, 2.7.6)

test.describe("AC-ft-187 | 2.7.6, 2.6.3 | SC-7 | negative — adding the same spouse again", () => {
  async function arrange(page: Page) {
    await signInAsAdmin(page);
    const priya = await person(page, PRIYA, "FEMALE");
    await setSpousesThroughApi(page, ARUN.id, [{ id: priya, status: "DIVORCED" }]);
    await editArun(page);
    await addSpouse(page, PRIYA, { status: "CURRENT" });
    await save(page);
  }

  test('AC-ft-187a: it is rejected with "Arun Mehta is already Priya Shah\'s spouse."', async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.alreadySpouse(ARUN.fullName, PRIYA))).toBeVisible();
  });

  test("AC-ft-187b: Arun still has one link to Priya, divorced", async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.alreadySpouse(ARUN.fullName, PRIYA))).toBeVisible();
    expect((await spousesOf(page, ARUN.id)).map((s) => [s.person.fullName, s.status])).toEqual([[PRIYA, "DIVORCED"]]);
  });
});

test.describe("AC-ft-188 | 2.6.3 | SC-6 | happy — remarriage by changing the status", () => {
  test("AC-ft-188: the save succeeds, and Arun and Priya have one link, current", async ({ page }) => {
    await signInAsAdmin(page);
    const priya = await person(page, PRIYA, "FEMALE");
    await setSpousesThroughApi(page, ARUN.id, [{ id: priya, status: "DIVORCED" }]);
    await editArun(page);
    await setSpouse(spouseEntry(page, PRIYA), { status: "CURRENT" });
    expect((await save(page)).status()).toBe(200);
    expect((await spousesOf(page, ARUN.id)).map((s) => [s.person.fullName, s.status])).toEqual([[PRIYA, "CURRENT"]]);
    expect((await spousesOf(page, priya)).map((s) => [s.person.fullName, s.status])).toEqual([[ARUN.fullName, "CURRENT"]]);
  });
});

// ---------------------------------------------------------------------------
// Spouse can't be a parent, child, sibling or themselves (2.7.3, 2.7.5)

/** "It's rejected with <text> and no spouse link is saved", as two tests. */
function rejectedSpouse(ac: string, title: string, arrange: (page: Page) => Promise<{ id: string; text: string }>) {
  test.describe(`${ac} | ${title}`, () => {
    test(`${ac}a: it is rejected with the message`, async ({ page }) => {
      const { text } = await arrange(page);
      await expect(message(page, text)).toBeVisible();
    });

    test(`${ac}b: no spouse link is saved`, async ({ page }) => {
      const { id, text } = await arrange(page);
      await expect(message(page, text)).toBeVisible();
      expect(await spousesOf(page, id)).toEqual([]);
    });
  });
}

rejectedSpouse("AC-ft-45", "2.7.3 | SC-7 | negative — Ravi, Arun's father, as Arun's spouse", async (page) => {
  await signInAsAdmin(page);
  await updateThroughApi(page, ARUN.id, { father: { id: RAVI.id, fullName: RAVI.fullName } });
  await editArun(page);
  await addSpouse(page, RAVI.fullName, { status: "CURRENT" });
  await save(page);
  return { id: ARUN.id, text: PERSON_MESSAGES.spouseOfOwn(ARUN.fullName, "parent") };
});

rejectedSpouse("AC-ft-46", "2.7.3 | SC-7 | negative — Meera, Ravi's daughter, as Ravi's spouse", async (page) => {
  await signInAsAdmin(page);
  await person(page, MEERA, "FEMALE", { father: { id: RAVI.id } });
  await openEdit(page, RAVI.id, RAVI.fullName, { signedIn: true });
  await addSpouse(page, MEERA, { status: "CURRENT" });
  await save(page);
  return { id: RAVI.id, text: PERSON_MESSAGES.spouseOfOwn(RAVI.fullName, "child") };
});

rejectedSpouse("AC-ft-47", "2.7.3 | SC-7 | negative — Meera, Arun's sister, as Arun's spouse", async (page) => {
  await signInAsAdmin(page);
  await updateThroughApi(page, ARUN.id, { father: { id: RAVI.id, fullName: RAVI.fullName } });
  await person(page, MEERA, "FEMALE", { father: { id: RAVI.id } });
  await editArun(page);
  await addSpouse(page, MEERA, { status: "CURRENT" });
  await save(page);
  return { id: ARUN.id, text: PERSON_MESSAGES.spouseOfOwn(ARUN.fullName, "sibling") };
});

rejectedSpouse("AC-ft-186", "2.7.5 | SC-7 | negative — Arun as his own spouse", async (page) => {
  await signInAsAdmin(page);
  await editArun(page);
  await addSpouse(page, ARUN.fullName, { status: "CURRENT" });
  await save(page);
  return { id: ARUN.id, text: PERSON_MESSAGES.ownSpouse(ARUN.fullName) };
});

test.describe("AC-ft-48 | 2.7.3 | SC-7 | negative — Arun's spouse Neha as his mother", () => {
  async function arrange(page: Page) {
    // Given Neha is Arun's spouse (no birth date recorded); Arun has no mother set.
    await signInAsAdmin(page);
    const neha = await person(page, NEHA, "FEMALE");
    await setSpousesThroughApi(page, ARUN.id, [{ id: neha, status: "CURRENT" }]);
    await editArun(page);
    await pickParent(page, FORM.mother, NEHA);
    await save(page);
  }
  const text = PERSON_MESSAGES.spouseAlsoParent(NEHA, ARUN.fullName, "mother");

  test("AC-ft-48a: it is rejected with the already-a-spouse message", async ({ page }) => {
    await arrange(page);
    await expect(message(page, text)).toBeVisible();
  });

  test("AC-ft-48b: Arun still has no mother", async ({ page }) => {
    await arrange(page);
    await expect(message(page, text)).toBeVisible();
    expect((await stored(page, ARUN.id)).mother).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Marriage date within both lifetimes (2.9.2, 2.9.3, 2.9.4.3, 2.9.4.4)

rejectedSpouse("AC-ft-56", "2.9.2 | SC-24 | negative — married before Arun was born", async (page) => {
  await signInAsAdmin(page);
  await updateThroughApi(page, ARUN.id, { birthDate: full(10, 1, 1980) });
  await person(page, NEHA, "FEMALE", { birthDate: year(1982) });
  await editArun(page);
  await addSpouse(page, NEHA, { status: "CURRENT", marriageDate: { day: 5, month: 5, year: 1979 } });
  await save(page);
  return { id: ARUN.id, text: PERSON_MESSAGES.marriageWithinLifetimes };
});

rejectedSpouse("AC-ft-57", "2.9.2 | SC-24 | negative — married after Priya died", async (page) => {
  await signInAsAdmin(page);
  await person(page, PRIYA, "FEMALE", { birthDate: year(1981), status: "DECEASED", deathDate: full(1, 6, 2015) });
  await editArun(page);
  await addSpouse(page, PRIYA, { status: "CURRENT", marriageDate: { day: 1, month: 1, year: 2016 } });
  await save(page);
  return { id: ARUN.id, text: PERSON_MESSAGES.marriageWithinLifetimes };
});

rejectedSpouse("AC-ft-60", "2.9.3 | SC-24 | negative — a marriage date after today (the device's date)", async (page) => {
  // Given today, on the admin's device, is 13/12/2026 (2.9.5).
  await page.clock.setFixedTime(new Date(2026, 11, 13, 12, 0, 0));
  await signInAsAdmin(page);
  await person(page, NEHA, "FEMALE");
  await editArun(page);
  await addSpouse(page, NEHA, { status: "CURRENT", marriageDate: { day: 14, month: 12, year: 2026 } });
  await save(page);
  return { id: ARUN.id, text: PERSON_MESSAGES.futureDate("Marriage") };
});

test.describe("AC-ft-64 | 2.9.4.3 | SC-24 | edge — year-only marriage in the year of a year-only death", () => {
  test("AC-ft-64: the spouse link saves", async ({ page }) => {
    await signInAsAdmin(page);
    const priya = await person(page, PRIYA, "FEMALE", { birthDate: year(1981), status: "DECEASED", deathDate: year(2015) });
    await editArun(page);
    await addSpouse(page, PRIYA, { status: "WIDOWED", marriageDate: { year: 2015 } });
    expect((await save(page)).status()).toBe(200);
    expect(await spousesOf(page, ARUN.id)).toEqual([{ person: { id: priya, fullName: PRIYA }, status: "WIDOWED", marriageDate: year(2015) }]);
  });
});

test.describe("AC-ft-204 | 2.9.4.4 | SC-24 | edge — a full marriage date in the year of a year-only death", () => {
  test("AC-ft-204: the spouse link saves", async ({ page }) => {
    await signInAsAdmin(page);
    const priya = await person(page, PRIYA, "FEMALE", { birthDate: year(1981), status: "DECEASED", deathDate: year(2015) });
    await editArun(page);
    await addSpouse(page, PRIYA, { status: "WIDOWED", marriageDate: { day: 1, month: 6, year: 2015 } });
    expect((await save(page)).status()).toBe(200);
    expect(await spousesOf(page, ARUN.id)).toEqual([
      { person: { id: priya, fullName: PRIYA }, status: "WIDOWED", marriageDate: full(1, 6, 2015) },
    ]);
  });
});

for (const [ac, clause, marriage] of [
  ["AC-ft-140", "2.9.4.3", { year: 1983 }],
  ["AC-ft-203", "2.9.4.4", { day: 5, month: 5, year: 1983 }],
] as const) {
  test.describe(`${ac} | ${clause} | SC-24 | negative — married in Meera's year-only birth year`, () => {
    async function arrange(page: Page) {
      // Given Meera is born "1983" (year only), and "Vikram Rao" (Male) is born 1980 and isn't her spouse.
      await signInAsAdmin(page);
      const meera = await person(page, MEERA, "FEMALE", { birthDate: year(1983) });
      await person(page, VIKRAM, "MALE", { birthDate: year(1980) });
      await openEdit(page, meera, MEERA, { signedIn: true });
      await addSpouse(page, VIKRAM, { status: "CURRENT", marriageDate: marriage });
      await save(page);
      return meera;
    }

    test(`${ac}a: nothing is saved`, async ({ page }) => {
      const meera = await arrange(page);
      await expect(message(page, PERSON_MESSAGES.marriageWithinLifetimes)).toBeVisible();
      expect(await spousesOf(page, meera)).toEqual([]);
    });

    test(`${ac}b: "Marriage date must be within both spouses' lifetimes." is shown`, async ({ page }) => {
      await arrange(page);
      await expect(message(page, PERSON_MESSAGES.marriageWithinLifetimes)).toBeVisible();
    });
  });
}

// ---------------------------------------------------------------------------
// Removing a spouse link (3.5)

test.describe("AC-ft-73 | 3.5 | SC-25 | happy — removing the spouse link (partial: the search screen is UOW-13)", () => {
  test("AC-ft-73: Neha is no longer Arun's spouse, and is still found by search", async ({ page }) => {
    await signInAsAdmin(page);
    const neha = await person(page, NEHA, "FEMALE");
    await setSpousesThroughApi(page, ARUN.id, [{ id: neha, status: "CURRENT" }]);
    await editArun(page);
    await spouseEntry(page, NEHA).getByRole("button", { name: FORM.removeLink }).click();
    expect((await save(page)).status()).toBe(200);
    expect(await spousesOf(page, ARUN.id)).toEqual([]);
    expect(await spousesOf(page, neha)).toEqual([]);
    expect(await searchNames(page, "Neha")).toContain(NEHA);
  });
});
