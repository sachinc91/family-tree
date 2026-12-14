// UOW-04 — Person record: required fields and field validation
// Written test-first (2026-12-13) from Vision Doc v0.18 §14, before any implementation.
// Depth: exactly the ACs (owner, 2026-12-13). A Then with independent outcomes is split
// (a / b / c), because each part can fail on its own.
//
// Partial coverage, by design of the unit order:
// - "Arun's record is open for editing": Edit opens from "View details" (§8.1), which
//   UOW-12 builds. Until then these tests open the Edit form at its address.
// - AC-ft-28, 31 and 75 also check the tree node (UOW-10) and "View details" (UOW-12).
//   Here they check what this unit owns: the value is saved and comes back exactly as
//   typed, and nothing typed runs. The node / View details halves belong with those units.
import { expect, test, type Page } from "@playwright/test";
import { fillName, expectName, firstNameBox, lastNameBox } from "../fixtures/person-form.ts";
import { clearSignInFailures, countPeople, resetPeople } from "../fixtures/db.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { ARUN, FORM, PERSON_MESSAGES, SEEDED_PERSON } from "../fixtures/test-data.ts";

const SEED = [SEEDED_PERSON, ARUN] as const;

test.beforeEach(() => {
  clearSignInFailures();
  resetPeople(SEED);
});

/** Any alert() from typed markup would open a dialog; record them so a test can fail on one. */
function watchDialogs(page: Page): string[] {
  const opened: string[] = [];
  page.on("dialog", async (dialog) => {
    opened.push(dialog.message());
    await dialog.dismiss();
  });
  return opened;
}

async function openAddPerson(page: Page) {
  await signInAsAdmin(page);
  await page.getByRole("button", { name: FORM.addPersonButton }).click();
  await expect(firstNameBox(page)).toBeVisible();
}

async function openEdit(page: Page, id: string, fullName: string) {
  await signInAsAdmin(page);
  await page.goto(FORM.editPath(id));
  await expectName(page, fullName);
}

/** Press Save and wait for the API's answer (§11 POST / PUT /api/people), whatever it is. */
async function save(page: Page) {
  const answered = page.waitForResponse(
    (r) => r.url().includes("/api/people") && ["POST", "PUT"].includes(r.request().method()),
  );
  await page.getByRole("button", { name: FORM.save }).click();
  return answered;
}

/** Press Save when the form is expected to refuse it: wait for the messages, not a response. */
async function pressSave(page: Page) {
  await page.getByRole("button", { name: FORM.save }).click();
}

type StoredPerson = {
  id: string;
  fullName: string;
  gender: string;
  contactNumber: string | null;
  alternateContactNumber: string | null;
  homeAddress: string | null;
  mapLink: string | null;
};

async function stored(page: Page, id: string): Promise<StoredPerson> {
  const response = await page.request.get(`/api/people/${id}`);
  expect(response.status()).toBe(200);
  return (await response.json()) as StoredPerson;
}

const message = (page: Page, text: string) => page.getByText(text, { exact: true });

// ---------------------------------------------------------------------------
// Required fields (1.1, 1.1.1, 1.1.2) and gender (1.3), on "Add person"

test.describe("AC-ft-2 | 1.1.1 | SC-1 | negative — Add person, gender Male, full name blank", () => {
  test("AC-ft-2a: nothing is saved", async ({ page }) => {
    await openAddPerson(page);
    await page.getByRole("radio", { name: FORM.male, exact: true }).check();
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.noFirstName)).toBeVisible();
    await expect(message(page, PERSON_MESSAGES.noLastName)).toBeVisible();
    expect(countPeople()).toBe(SEED.length);
  });

  test('AC-ft-2b: "Enter a full name." is shown', async ({ page }) => {
    await openAddPerson(page);
    await page.getByRole("radio", { name: FORM.male, exact: true }).check();
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.noFirstName)).toBeVisible();
    await expect(message(page, PERSON_MESSAGES.noLastName)).toBeVisible();
  });
});

test.describe('AC-ft-3 | 1.1.1 | SC-1 | negative — Add person, full name "Asha Rao", no gender', () => {
  test("AC-ft-3a: nothing is saved", async ({ page }) => {
    await openAddPerson(page);
    await fillName(page, "Asha Rao");
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.noGender)).toBeVisible();
    expect(countPeople()).toBe(SEED.length);
  });

  test('AC-ft-3b: "Choose a gender." is shown', async ({ page }) => {
    await openAddPerson(page);
    await fillName(page, "Asha Rao");
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.noGender)).toBeVisible();
  });
});

test.describe("AC-ft-4 | 1.1.1 | SC-1 | negative — Add person, no full name and no gender", () => {
  test("AC-ft-4a: nothing is saved", async ({ page }) => {
    await openAddPerson(page);
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.noFirstName)).toBeVisible();
    await expect(message(page, PERSON_MESSAGES.noLastName)).toBeVisible();
    expect(countPeople()).toBe(SEED.length);
  });

  test('AC-ft-4b: both "Enter a full name." and "Choose a gender." are shown', async ({ page }) => {
    await openAddPerson(page);
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.noFirstName)).toBeVisible();
    await expect(message(page, PERSON_MESSAGES.noLastName)).toBeVisible();
    await expect(message(page, PERSON_MESSAGES.noGender)).toBeVisible();
  });
});

test.describe("AC-ft-5 | 1.3 | SC-4 | happy — the gender control", () => {
  test("AC-ft-5: it offers exactly two options, Male and Female, and nothing else", async ({ page }) => {
    await openAddPerson(page);
    const options = page.getByRole("radiogroup", { name: FORM.gender }).getByRole("radio");
    await expect(options).toHaveCount(2);
    await expect(page.getByRole("radio", { name: FORM.male, exact: true })).toBeVisible();
    await expect(page.getByRole("radio", { name: FORM.female, exact: true })).toBeVisible();
  });
});

test.describe("AC-ft-119 | 1.1.2 | SC-35 | negative — full name of three spaces", () => {
  test("AC-ft-119a: nothing is saved", async ({ page }) => {
    await openAddPerson(page);
    await page.getByRole("radio", { name: FORM.male, exact: true }).check();
    await firstNameBox(page).fill("   ");
    await lastNameBox(page).fill("   ");
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.noFirstName)).toBeVisible();
    await expect(message(page, PERSON_MESSAGES.noLastName)).toBeVisible();
    expect(countPeople()).toBe(SEED.length);
  });

  test('AC-ft-119b: "Enter a full name." is shown', async ({ page }) => {
    await openAddPerson(page);
    await page.getByRole("radio", { name: FORM.male, exact: true }).check();
    await firstNameBox(page).fill("   ");
    await lastNameBox(page).fill("   ");
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.noFirstName)).toBeVisible();
    await expect(message(page, PERSON_MESSAGES.noLastName)).toBeVisible();
  });
});

test.describe("AC-ft-120 | 1.1.2 | SC-35 | edge — spaces around the full name", () => {
  test('AC-ft-120: "  Asha Rao  " is saved as "Asha Rao"', async ({ page }) => {
    await openAddPerson(page);
    await fillName(page, "  Asha Rao  ");
    await page.getByRole("radio", { name: FORM.female, exact: true }).check();
    const response = await save(page);
    expect(response.status()).toBe(201);
    const { id } = (await response.json()) as { id: string };
    expect((await stored(page, id)).fullName).toBe("Asha Rao");
  });
});

// ---------------------------------------------------------------------------
// Maximum lengths (1.1.3)

test.describe("AC-ft-121 / 122 | 1.1.3 | SC-35 — name lengths", () => {
  test("AC-ft-121: first and last names of exactly 50 characters are saved in full", async ({ page }) => {
    const [first, last] = ["A" + "a".repeat(49), "B" + "b".repeat(49)];
    await openAddPerson(page);
    await page.getByRole("radio", { name: FORM.female, exact: true }).check();
    await fillName(page, `${first} ${last}`);
    const response = await save(page);
    expect(response.status()).toBe(201);
    const { id } = (await response.json()) as { id: string };
    expect((await stored(page, id)).fullName).toBe(`${first} ${last}`);
  });

  test("AC-ft-122: names of 51 characters aren't saved, and each box says why", async ({ page }) => {
    await openAddPerson(page);
    await page.getByRole("radio", { name: FORM.female, exact: true }).check();
    await fillName(page, `${"A".repeat(51)} ${"B".repeat(51)}`);
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.firstNameTooLong)).toBeVisible();
    await expect(message(page, PERSON_MESSAGES.lastNameTooLong)).toBeVisible();
    expect(countPeople()).toBe(SEED.length);
  });
});

test.describe("AC-ft-123 | 1.1.3 | SC-35 | negative — home address of 501 characters", () => {
  test("AC-ft-123a: nothing is saved", async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.homeAddress).fill("x".repeat(501));
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.addressTooLong)).toBeVisible();
    expect((await stored(page, ARUN.id)).homeAddress).toBeNull();
  });

  test('AC-ft-123b: "Home address can be up to 500 characters." is shown', async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.homeAddress).fill("x".repeat(501));
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.addressTooLong)).toBeVisible();
  });
});

test.describe("AC-ft-126 | 1.1.3 | SC-35 | negative — contact number of 21 digits", () => {
  test("AC-ft-126a: nothing is saved", async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.contactNumber, { exact: true }).fill("9".repeat(21));
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.contactTooLong)).toBeVisible();
    expect((await stored(page, ARUN.id)).contactNumber).toBeNull();
  });

  test('AC-ft-126b: "Contact number can be up to 20 characters." is shown', async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.contactNumber, { exact: true }).fill("9".repeat(21));
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.contactTooLong)).toBeVisible();
  });
});

test.describe("AC-ft-128 | 1.1.3 | SC-35 | negative — map location link of 2,001 characters", () => {
  const longLink = "https://" + "a".repeat(2001 - "https://".length);

  test("AC-ft-128a: nothing is saved", async ({ page }) => {
    expect(longLink).toHaveLength(2001);
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.mapLink).fill(longLink);
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.mapLinkTooLong)).toBeVisible();
    expect((await stored(page, ARUN.id)).mapLink).toBeNull();
  });

  test('AC-ft-128b: "Map location link can be up to 2,000 characters." is shown', async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.mapLink).fill(longLink);
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.mapLinkTooLong)).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// Contact number format (1.1.4)

test.describe('AC-ft-124 | 1.1.4 | SC-35 | negative — contact number "98abc12345"', () => {
  test("AC-ft-124a: nothing is saved", async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.contactNumber, { exact: true }).fill("98abc12345");
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.contactFormat)).toBeVisible();
    expect((await stored(page, ARUN.id)).contactNumber).toBeNull();
  });

  test("AC-ft-124b: the contact-number format message is shown", async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.contactNumber, { exact: true }).fill("98abc12345");
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.contactFormat)).toBeVisible();
  });
});

test.describe('AC-ft-125 | 1.1.4 | SC-35 | happy — contact number "+91 (22) 555-0101"', () => {
  test('AC-ft-125: it is saved exactly as "+91 (22) 555-0101"', async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.contactNumber, { exact: true }).fill("+91 (22) 555-0101");
    const response = await save(page);
    expect(response.status()).toBe(200);
    expect((await stored(page, ARUN.id)).contactNumber).toBe("+91 (22) 555-0101");
  });
});

test.describe('AC-ft-127 | 1.1.4 | SC-35 | negative — alternate contact number "call me"', () => {
  test("AC-ft-127a: nothing is saved", async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.alternateContactNumber).fill("call me");
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.contactFormat)).toBeVisible();
    expect((await stored(page, ARUN.id)).alternateContactNumber).toBeNull();
  });

  test("AC-ft-127b: the contact-number format message is shown", async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.alternateContactNumber).fill("call me");
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.contactFormat)).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// Plain text (1.9)

test.describe("AC-ft-28 | 1.9 | SC-34 | security — markup in a full name (partial: node and View details in UOW-10/12)", () => {
  test("AC-ft-28: `<b>Asha</b> Rao` is saved and comes back exactly as typed", async ({ page }) => {
    const dialogs = watchDialogs(page);
    await openAddPerson(page);
    await fillName(page, "<b>Asha</b> Rao");
    await page.getByRole("radio", { name: FORM.female, exact: true }).check();
    const response = await save(page);
    expect(response.status()).toBe(201);
    const { id } = (await response.json()) as { id: string };

    expect((await stored(page, id)).fullName).toBe("<b>Asha</b> Rao");
    await page.goto(FORM.editPath(id));
    await expectName(page, "<b>Asha</b> Rao");
    await expect(page.locator("b")).toHaveCount(0);
    expect(dialogs).toEqual([]);
  });
});

for (const [ac, label, field] of [
  ["AC-ft-29", FORM.contactNumber, "contactNumber"],
  ["AC-ft-30", FORM.alternateContactNumber, "alternateContactNumber"],
] as const) {
  test.describe(`${ac} | 1.9, 1.1.4 | SC-34 | security — <script> in the ${label.toLowerCase()}`, () => {
    const script = "<script>alert(1)</script>";

    test(`${ac}a: nothing is saved`, async ({ page }) => {
      await openEdit(page, ARUN.id, ARUN.fullName);
      await page.getByLabel(label, { exact: true }).fill(script);
      await pressSave(page);
      await expect(message(page, PERSON_MESSAGES.contactFormat)).toBeVisible();
      expect((await stored(page, ARUN.id))[field]).toBeNull();
    });

    test(`${ac}b: the contact-number format message is shown`, async ({ page }) => {
      await openEdit(page, ARUN.id, ARUN.fullName);
      await page.getByLabel(label, { exact: true }).fill(script);
      await pressSave(page);
      await expect(message(page, PERSON_MESSAGES.contactFormat)).toBeVisible();
    });

    test(`${ac}c: no script runs`, async ({ page }) => {
      const dialogs = watchDialogs(page);
      await openEdit(page, ARUN.id, ARUN.fullName);
      await page.getByLabel(label, { exact: true }).fill(script);
      await pressSave(page);
      await expect(message(page, PERSON_MESSAGES.contactFormat)).toBeVisible();
      expect(dialogs).toEqual([]);
    });
  });
}

test.describe("AC-ft-31 | 1.9 | SC-34 | security — markup in the home address (partial: View details in UOW-12)", () => {
  const markup = "<img src=x onerror=alert(1)>";

  test("AC-ft-31a: the text is saved and shown exactly as typed", async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.homeAddress).fill(markup);
    expect((await save(page)).status()).toBe(200);
    expect((await stored(page, ARUN.id)).homeAddress).toBe(markup);
    await page.goto(FORM.editPath(ARUN.id));
    await expect(page.getByLabel(FORM.homeAddress)).toHaveValue(markup);
  });

  test("AC-ft-31b: no image loads and no script runs", async ({ page }) => {
    const dialogs = watchDialogs(page);
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.homeAddress).fill(markup);
    expect((await save(page)).status()).toBe(200);
    await page.goto(FORM.editPath(ARUN.id));
    await expect(page.getByLabel(FORM.homeAddress)).toHaveValue(markup);
    await expect(page.locator('img[src="x"]')).toHaveCount(0);
    expect(dialogs).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Editing (4.1) and a blocked save (1.1.5, 1.5.3)

test.describe("AC-ft-75 | 4.1 | — | end-to-end — renaming Arun (partial: the node in UOW-10)", () => {
  test('AC-ft-75: after saving "Arun K. Mehta", his record has the new name', async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await fillName(page, "Arun K. Mehta");
    expect((await save(page)).status()).toBe(200);
    expect((await stored(page, ARUN.id)).fullName).toBe("Arun K. Mehta");
    await page.goto(FORM.editPath(ARUN.id));
    await expectName(page, "Arun K. Mehta");
  });
});

test.describe('AC-ft-129 | 1.1.5, 1.5.3 | SC-22 | negative — contact "9800000002" with map link "my village"', () => {
  async function enterAndSave(page: Page) {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.contactNumber, { exact: true }).fill("9800000002");
    await page.getByLabel(FORM.mapLink).fill("my village");
    await pressSave(page);
    await expect(message(page, PERSON_MESSAGES.mapLinkFormat)).toBeVisible();
  }

  test("AC-ft-129a: nothing is saved, including the contact number", async ({ page }) => {
    await enterAndSave(page);
    const arun = await stored(page, ARUN.id);
    expect(arun.contactNumber).toBeNull();
    expect(arun.mapLink).toBeNull();
  });

  test('AC-ft-129b: "9800000002" and "my village" are still on the form', async ({ page }) => {
    await enterAndSave(page);
    await expect(page.getByLabel(FORM.contactNumber, { exact: true })).toHaveValue("9800000002");
    await expect(page.getByLabel(FORM.mapLink)).toHaveValue("my village");
  });
});
