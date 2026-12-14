// UOW-06 — Parent links and lineage rules
// Written test-first (2026-12-13) from Vision Doc v0.18 §14, before any implementation.
// Depth: exactly the ACs (owner, 2026-12-13). "It's rejected with <message> and <nothing
// changed>" is split (a / b): the message and the unchanged record can each fail alone.
//
// Partial coverage, by design of the unit order:
// - AC-ft-33 "Expanding Arun shows Ravi and Sita": expanding is UOW-11. Here: they are saved
//   as his parents.
// - AC-ft-71 / 72 "found by search": the search screen is UOW-13. Here: the search API
//   (§11 GET /api/people?search=) still finds them.
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, resetPeople } from "../fixtures/db.ts";
import {
  createThroughApi,
  fillDate,
  openEdit,
  parentField,
  pickParent,
  save,
  searchNames,
  stored,
  updateThroughApi,
  watchDialogs,
} from "../fixtures/person-form.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { ARUN, FORM, PERSON_MESSAGES, SEEDED_PERSON as RAVI, SITA, named } from "../fixtures/test-data.ts";

const SEED = [RAVI, ARUN, SITA] as const;

test.beforeEach(() => {
  clearSignInFailures();
  resetPeople(SEED);
});

const message = (page: Page, text: string) => page.getByText(text, { exact: true });

/** Sign in, set up the Given through the API, then open the person's record for editing. */
async function given(page: Page, setUp: () => Promise<void> = async () => {}) {
  await signInAsAdmin(page);
  await setUp();
}

async function editArun(page: Page) {
  await openEdit(page, ARUN.id, ARUN.fullName, { signedIn: true });
}

// ---------------------------------------------------------------------------
// Setting parents (2.1, 3.1)

test.describe("AC-ft-33 | 2.1 | SC-5 | happy — setting both parents (partial: expanding is UOW-11)", () => {
  test("AC-ft-33: Ravi and Sita are saved as Arun's father and mother", async ({ page }) => {
    await given(page);
    await editArun(page);
    await pickParent(page, FORM.father, RAVI.fullName);
    await pickParent(page, FORM.mother, SITA.fullName);
    expect((await save(page)).status()).toBe(200);
    const arun = await stored(page, ARUN.id);
    expect(arun.father?.id).toBe(RAVI.id);
    expect(arun.mother?.id).toBe(SITA.id);
  });
});

test.describe("AC-ft-65 | 3.1 | SC-9 | happy — picking an existing person", () => {
  test("AC-ft-65: Ravi, picked from the list of existing people, is saved as Arun's father", async ({ page }) => {
    await given(page);
    await editArun(page);
    await pickParent(page, FORM.father, RAVI.fullName);
    expect((await save(page)).status()).toBe(200);
    expect((await stored(page, ARUN.id)).father?.id).toBe(RAVI.id);
  });
});

test.describe("AC-ft-66 | 3.1 | SC-9 | happy — creating a new person as the father", () => {
  test("AC-ft-66: a new person, Suresh Mehta, is created and saved as Arun's father", async ({ page }) => {
    await given(page);
    await editArun(page);
    const father = parentField(page, FORM.father);
    await father.getByRole("button", { name: FORM.createNewPerson }).click();
    await father.getByLabel(FORM.newPersonFirstName).fill("Suresh");
    await father.getByLabel(FORM.newPersonLastName).fill("Mehta");
    await father.getByRole("radiogroup", { name: FORM.newPersonGender }).getByRole("radio", { name: FORM.male, exact: true }).check();
    expect((await save(page)).status()).toBe(200);

    const arun = await stored(page, ARUN.id);
    expect(arun.father?.fullName).toBe("Suresh Mehta");
    const suresh = await stored(page, arun.father!.id);
    expect(suresh.fullName).toBe("Suresh Mehta");
    expect(suresh.gender).toBe("MALE");
  });
});

// ---------------------------------------------------------------------------
// Own ancestor (2.7.1)

test.describe("AC-ft-43 | 2.7.1 | SC-7 | negative — Arun as his own father", () => {
  // Given Arun has no father and no birth date, so only the ancestor rule applies.
  test('AC-ft-43a: it is rejected with "This would make Arun Mehta their own ancestor."', async ({ page }) => {
    await given(page);
    await editArun(page);
    await pickParent(page, FORM.father, ARUN.fullName);
    await save(page);
    await expect(message(page, PERSON_MESSAGES.ownAncestor(ARUN.fullName))).toBeVisible();
  });

  test("AC-ft-43b: Arun still has no father", async ({ page }) => {
    await given(page);
    await editArun(page);
    await pickParent(page, FORM.father, ARUN.fullName);
    await save(page);
    await expect(message(page, PERSON_MESSAGES.ownAncestor(ARUN.fullName))).toBeVisible();
    expect((await stored(page, ARUN.id)).father).toBeNull();
  });
});

test.describe("AC-ft-44 | 2.7.1 | SC-7 | negative — Arun's son Rohan as Arun's father", () => {
  async function arrange(page: Page) {
    // Given Arun is the father of "Rohan Mehta" (Male, no birth date), and Arun has no father.
    await given(page, async () => {
      await createThroughApi(page, { fullName: "Rohan Mehta", gender: "MALE", father: { id: ARUN.id } });
    });
    await editArun(page);
    await pickParent(page, FORM.father, "Rohan Mehta");
    await save(page);
  }

  test('AC-ft-44a: it is rejected with "This would make Arun Mehta their own ancestor."', async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.ownAncestor(ARUN.fullName))).toBeVisible();
  });

  test("AC-ft-44b: Arun still has no father", async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.ownAncestor(ARUN.fullName))).toBeVisible();
    expect((await stored(page, ARUN.id)).father).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Father Male, mother Female (2.7.4)

test.describe("AC-ft-49 | 2.7.4 | SC-7 | negative — Sita (Female) as Arun's father", () => {
  test('AC-ft-49a: it is rejected with "A father must be Male."', async ({ page }) => {
    await given(page);
    await editArun(page);
    await pickParent(page, FORM.father, SITA.fullName);
    await save(page);
    await expect(message(page, PERSON_MESSAGES.fatherMale)).toBeVisible();
  });

  test("AC-ft-49b: Arun still has no father", async ({ page }) => {
    await given(page);
    await editArun(page);
    await pickParent(page, FORM.father, SITA.fullName);
    await save(page);
    await expect(message(page, PERSON_MESSAGES.fatherMale)).toBeVisible();
    expect((await stored(page, ARUN.id)).father).toBeNull();
  });
});

test.describe("AC-ft-50 | 2.7.4 | SC-7 | negative — Ravi (Male) as Arun's mother", () => {
  test('AC-ft-50a: it is rejected with "A mother must be Female."', async ({ page }) => {
    await given(page);
    await editArun(page);
    await pickParent(page, FORM.mother, RAVI.fullName);
    await save(page);
    await expect(message(page, PERSON_MESSAGES.motherFemale)).toBeVisible();
  });

  test("AC-ft-50b: Arun still has no mother", async ({ page }) => {
    await given(page);
    await editArun(page);
    await pickParent(page, FORM.mother, RAVI.fullName);
    await save(page);
    await expect(message(page, PERSON_MESSAGES.motherFemale)).toBeVisible();
    expect((await stored(page, ARUN.id)).mother).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Parent born before child (2.8, 2.9.4.2)

const ARUN_BORN = { year: 1980, month: 1, day: 10 };

test.describe("AC-ft-51 | 2.8 | SC-8 | negative — a father born after Arun", () => {
  async function arrange(page: Page) {
    // Given Arun (born 10/01/1980) has no father; "Vikram Rao" is Male, born 05/05/1990.
    await given(page, async () => {
      await updateThroughApi(page, ARUN.id, { birthDate: ARUN_BORN });
      await createThroughApi(page, { fullName: "Vikram Rao", gender: "MALE", birthDate: { year: 1990, month: 5, day: 5 } });
    });
    await editArun(page);
    await pickParent(page, FORM.father, "Vikram Rao");
    await save(page);
  }

  test('AC-ft-51a: it is rejected with "A parent must be born before their child."', async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.parentBornBefore)).toBeVisible();
  });

  test("AC-ft-51b: Arun still has no father", async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.parentBornBefore)).toBeVisible();
    expect((await stored(page, ARUN.id)).father).toBeNull();
  });
});

test.describe("AC-ft-53 | 2.8 | SC-8 | edge — a father born the same day as Arun", () => {
  async function arrange(page: Page) {
    // Given Arun (born 10/01/1980) has no father; "Vikram Rao" is Male, born 10/01/1980.
    await given(page, async () => {
      await updateThroughApi(page, ARUN.id, { birthDate: ARUN_BORN });
      await createThroughApi(page, { fullName: "Vikram Rao", gender: "MALE", birthDate: ARUN_BORN });
    });
    await editArun(page);
    await pickParent(page, FORM.father, "Vikram Rao");
    await save(page);
  }

  test('AC-ft-53a: it is rejected with "A parent must be born before their child."', async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.parentBornBefore)).toBeVisible();
  });

  test("AC-ft-53b: Arun still has no father", async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.parentBornBefore)).toBeVisible();
    expect((await stored(page, ARUN.id)).father).toBeNull();
  });
});

test.describe("AC-ft-52 | 2.8 | SC-8 | negative — moving a father's birth date after his child's", () => {
  async function arrange(page: Page) {
    // Given Ravi (born 05/05/1950) is the father of Arun (born 10/01/1980).
    await given(page, async () => {
      await updateThroughApi(page, RAVI.id, { birthDate: { year: 1950, month: 5, day: 5 } });
      await updateThroughApi(page, ARUN.id, { birthDate: ARUN_BORN, father: { id: RAVI.id, fullName: RAVI.fullName } });
    });
    // When the admin changes Ravi's birth date to 05/05/1990 and saves.
    await openEdit(page, RAVI.id, RAVI.fullName, { signedIn: true });
    await fillDate(page, FORM.birthDate, { day: 5, month: 5, year: 1990 });
    await save(page);
  }

  test('AC-ft-52a: it is rejected with "A parent must be born before their child."', async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.parentBornBefore)).toBeVisible();
  });

  test("AC-ft-52b: Ravi's birth date stays 05/05/1950", async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.parentBornBefore)).toBeVisible();
    expect((await stored(page, RAVI.id)).birthDate).toEqual({ year: 1950, month: 5, day: 5 });
  });
});

test.describe("AC-ft-63 | 2.9.4.2 | SC-24 | negative — a year-only mother born the same year as her child", () => {
  async function arrange(page: Page) {
    // Given "Asha Rao" (Female) has year-only birth date 1950; "Dev Rao" (Male) has birth
    // date 20/08/1950 and no mother.
    let devId = "";
    await given(page, async () => {
      await createThroughApi(page, { fullName: "Asha Rao", gender: "FEMALE", birthDate: { year: 1950, month: null, day: null } });
      devId = await createThroughApi(page, { fullName: "Dev Rao", gender: "MALE", birthDate: { year: 1950, month: 8, day: 20 } });
    });
    await openEdit(page, devId, "Dev Rao", { signedIn: true });
    await pickParent(page, FORM.mother, "Asha Rao");
    await save(page);
    return devId;
  }

  test("AC-ft-63a: it is rejected with the earlier-year message", async ({ page }) => {
    await arrange(page);
    await expect(message(page, PERSON_MESSAGES.parentEarlierYear)).toBeVisible();
  });

  test("AC-ft-63b: Dev still has no mother", async ({ page }) => {
    const devId = await arrange(page);
    await expect(message(page, PERSON_MESSAGES.parentEarlierYear)).toBeVisible();
    expect((await stored(page, devId)).mother).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Replacing and removing links (3.3, 3.5)

test.describe("AC-ft-70 | 3.3 | — | happy — replacing Arun's father", () => {
  test("AC-ft-70: Arun's father is Suresh, and Ravi is no longer Arun's father", async ({ page }) => {
    // Given Ravi is Arun's father; "Suresh Mehta" is Male, born 1948.
    let sureshId = "";
    await given(page, async () => {
      await updateThroughApi(page, ARUN.id, { father: { id: RAVI.id, fullName: RAVI.fullName } });
      sureshId = await createThroughApi(page, { fullName: "Suresh Mehta", gender: "MALE", birthDate: { year: 1948, month: null, day: null } });
    });
    await editArun(page);
    const father = parentField(page, FORM.father);
    await expect(father.getByText(named(RAVI.fullName))).toBeVisible();

    // When the admin replaces Arun's father with Suresh and saves.
    await father.getByRole("button", { name: FORM.removeLink }).click();
    await pickParent(page, FORM.father, "Suresh Mehta");
    expect((await save(page)).status()).toBe(200);

    // Then Arun's father is Suresh, and Ravi is no longer Arun's father.
    expect((await stored(page, ARUN.id)).father?.id).toBe(sureshId);
  });
});

test.describe("AC-ft-142 | 3.3 | SC-9 | happy — replacing a father asks for no confirmation", () => {
  test("AC-ft-142: no confirmation is asked, and Arun's father is Suresh", async ({ page }) => {
    // Given Arun's father is Ravi, and "Suresh Rao" (Male, born 1945) exists.
    let sureshId = "";
    await given(page, async () => {
      await updateThroughApi(page, ARUN.id, { father: { id: RAVI.id, fullName: RAVI.fullName } });
      sureshId = await createThroughApi(page, { fullName: "Suresh Rao", gender: "MALE", birthDate: { year: 1945, month: null, day: null } });
    });
    const dialogs = watchDialogs(page);
    await editArun(page);
    const father = parentField(page, FORM.father);
    await father.getByRole("button", { name: FORM.removeLink }).click();
    await pickParent(page, FORM.father, "Suresh Rao");

    // One press of Save is enough: it saves straight away, with no question in between.
    const response = await save(page);
    expect(response.status()).toBe(200);
    expect(dialogs).toEqual([]);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect((await stored(page, ARUN.id)).father?.id).toBe(sureshId);
  });
});

test.describe("AC-ft-71 | 3.5 | SC-25 | happy — removing Arun's father link (partial: the search screen is UOW-13)", () => {
  test("AC-ft-71: Arun's father is unknown, and Ravi is still found by search", async ({ page }) => {
    await given(page, async () => {
      await updateThroughApi(page, ARUN.id, { father: { id: RAVI.id, fullName: RAVI.fullName } });
    });
    await editArun(page);
    await parentField(page, FORM.father).getByRole("button", { name: FORM.removeLink }).click();
    expect((await save(page)).status()).toBe(200);
    expect((await stored(page, ARUN.id)).father).toBeNull();
    expect(await searchNames(page, "Ravi")).toContain(RAVI.fullName);
  });
});

test.describe("AC-ft-72 | 3.5 | SC-25 | happy — removing Arun's mother link (partial: the search screen is UOW-13)", () => {
  test("AC-ft-72: Arun's mother is unknown, and Sita is still found by search", async ({ page }) => {
    await given(page, async () => {
      await updateThroughApi(page, ARUN.id, { mother: { id: SITA.id, fullName: SITA.fullName } });
    });
    await editArun(page);
    await parentField(page, FORM.mother).getByRole("button", { name: FORM.removeLink }).click();
    expect((await save(page)).status()).toBe(200);
    expect((await stored(page, ARUN.id)).mother).toBeNull();
    expect(await searchNames(page, "Sita")).toContain(SITA.fullName);
  });
});
