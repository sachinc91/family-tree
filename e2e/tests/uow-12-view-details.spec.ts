// UOW-12 — View details: full record and labeled relatives
// Written test-first (2026-12-13) from Vision Doc v0.18 §14. Depth: exactly the ACs (owner).
//
// Partial coverage, finished by later units:
// - AC-ft-105 (a deleted brother isn't listed) needs Delete (UOW-15).
// - The "photos" field of AC-ft-99 / 100 arrives with photos (UOW-17, UOW-18).
// - "Opens View details" goes straight to /people/<id>; pressing the button on a node is
//   covered by AC-ft-98 (UOW-10).
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, resetPeople } from "../fixtures/db.ts";
import { createThroughApi, setSpousesThroughApi, updateThroughApi, type PartialDate } from "../fixtures/person-form.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { ARUN, SEEDED_PERSON as RAVI, SITA, named, plain } from "../fixtures/test-data.ts";

test.beforeEach(async ({ page }) => {
  clearSignInFailures();
  resetPeople([RAVI, ARUN, SITA]);
  await signInAsAdmin(page);
});

const full = (day: number, month: number, year: number): PartialDate => ({ year, month, day });
const yearOnly = (year: number): PartialDate => ({ year, month: null, day: null });

/** "The admin opens View details for X." */
async function openDetails(page: Page, id: string, fullName: string) {
  await page.goto(`/people/${id}`);
  await expect(page.getByRole("heading", { name: named(fullName) })).toBeVisible();
}

/** Every relative listed, as "Label: Name", in the order shown. */
async function relatives(page: Page): Promise<string[]> {
  const list = page.getByRole("list", { name: "Relatives" });
  if ((await list.count()) === 0) return [];
  return (await list.getByRole("listitem").allTextContents()).map((t) => plain(t.replace(/\s+/g, " ").trim()));
}

const parents = (father: { id: string; fullName: string } | null, mother: { id: string; fullName: string } | null) => ({ father, mother });

// ---------------------------------------------------------------------------------------
// 6.5: every field
// ---------------------------------------------------------------------------------------

test.describe("AC-ft-99 | 6.5 | SC-33 | happy — a living person's every field", () => {
  test("AC-ft-99: name, gender, birth date, contacts, address, map link and story are shown", async ({ page }) => {
    await updateThroughApi(page, ARUN.id, {
      birthDate: full(10, 1, 1980),
      contactNumber: "9800000001",
      alternateContactNumber: "9800000002",
      homeAddress: "12 Lake Road\nPune",
      mapLink: "https://maps.example.com/arun",
      story: "Arun grew up by the lake.",
    });
    await openDetails(page, ARUN.id, ARUN.fullName);

    await expect(page.getByText("Male", { exact: true })).toBeVisible();
    await expect(page.getByText("10/01/1980", { exact: true })).toBeVisible();
    await expect(page.getByText("Alive", { exact: true })).toBeVisible();
    await expect(page.getByText("9800000001", { exact: true })).toBeVisible();
    await expect(page.getByText("9800000002", { exact: true })).toBeVisible();
    await expect(page.getByText("12 Lake Road", { exact: false })).toBeVisible();
    await expect(page.getByText("Pune", { exact: false })).toBeVisible();
    await expect(page.getByText("Arun grew up by the lake.", { exact: true })).toBeVisible();
  });

  test("AC-ft-99b: the map link is a clickable link that opens in a new tab", async ({ page }) => {
    await updateThroughApi(page, ARUN.id, { mapLink: "https://maps.example.com/arun" });
    await openDetails(page, ARUN.id, ARUN.fullName);
    const link = page.getByRole("link", { name: "https://maps.example.com/arun", exact: true });
    await expect(link).toHaveAttribute("href", "https://maps.example.com/arun");
    await expect(link).toHaveAttribute("target", "_blank");
  });

  test("§8.1: fields with nothing in them are left out, not shown blank", async ({ page }) => {
    await openDetails(page, ARUN.id, ARUN.fullName); // only a name and gender
    for (const label of ["Contact number", "Alternate contact number", "Home address", "Map location link", "Story", "Birth date", "Death date"]) {
      await expect(page.getByText(label, { exact: true })).toHaveCount(0);
    }
  });
});

test.describe("AC-ft-100 | 6.5 | SC-33 | happy — a deceased person's every field", () => {
  test("AC-ft-100: both contact numbers, the home address and the death date are shown", async ({ page }) => {
    const gopal = await createThroughApi(page, {
      fullName: "Gopal Mehta",
      gender: "MALE",
      status: "DECEASED",
      birthDate: full(3, 4, 1925),
      deathDate: full(2, 3, 1998),
      contactNumber: "9811111111",
      alternateContactNumber: "9822222222",
      homeAddress: "4 Mill Street",
      story: "A teacher.",
    });
    await openDetails(page, gopal, "Gopal Mehta");

    await expect(page.getByText("Deceased", { exact: true })).toBeVisible();
    await expect(page.getByText("02/03/1998", { exact: true })).toBeVisible();
    await expect(page.getByText("9811111111", { exact: true })).toBeVisible();
    await expect(page.getByText("9822222222", { exact: true })).toBeVisible();
    await expect(page.getByText("4 Mill Street", { exact: true })).toBeVisible();
  });
});

// ---------------------------------------------------------------------------------------
// 6.6: labeled relatives
// ---------------------------------------------------------------------------------------

test.describe("AC-ft-101 | 6.6.1 | SC-33 | happy — father and mother", () => {
  test('AC-ft-101: lists "Father: Ravi Mehta" and "Mother: Sita Mehta"', async ({ page }) => {
    await updateThroughApi(page, ARUN.id, parents(RAVI, SITA));
    await openDetails(page, ARUN.id, ARUN.fullName);
    expect(await relatives(page)).toEqual(["Father: Ravi Mehta", "Mother: Sita Mehta"]);
  });
});

test.describe("AC-ft-102 | 6.6.1, 6.6.3, 2.2 | SC-33 | happy — a half-brother", () => {
  test('AC-ft-102: lists "Brother: Kiran Mehta"', async ({ page }) => {
    await updateThroughApi(page, ARUN.id, parents(RAVI, SITA));
    await createThroughApi(page, { fullName: "Kiran Mehta", gender: "MALE", father: { id: RAVI.id } });
    await openDetails(page, ARUN.id, ARUN.fullName);
    expect(await relatives(page)).toContain("Brother: Kiran Mehta");
  });
});

test.describe("AC-ft-103 | 6.6.1, 6.6.3 | SC-33 | happy — a sister", () => {
  test('AC-ft-103: lists "Sister: Meera Mehta"', async ({ page }) => {
    await updateThroughApi(page, ARUN.id, parents(RAVI, SITA));
    await createThroughApi(page, { fullName: "Meera Mehta", gender: "FEMALE", father: { id: RAVI.id }, mother: { id: SITA.id } });
    await openDetails(page, ARUN.id, ARUN.fullName);
    expect(await relatives(page)).toContain("Sister: Meera Mehta");
  });
});

test.describe("AC-ft-104 | 6.6.4 | SC-33 | negative — an unknown parent isn't listed", () => {
  test('AC-ft-104: no "Father" entry', async ({ page }) => {
    await updateThroughApi(page, ARUN.id, parents(null, SITA));
    await openDetails(page, ARUN.id, ARUN.fullName);
    const listed = await relatives(page);
    expect(listed).toEqual(["Mother: Sita Mehta"]);
    expect(listed.some((r) => r.startsWith("Father"))).toBe(false);
  });
});

test.describe("AC-ft-148 | 6.6.2 | SC-33 | happy — a son and a daughter", () => {
  test('AC-ft-148: lists "Son: Arun Mehta" and "Daughter: Meera Mehta"', async ({ page }) => {
    await updateThroughApi(page, ARUN.id, parents(RAVI, null));
    await createThroughApi(page, { fullName: "Meera Mehta", gender: "FEMALE", birthDate: yearOnly(1983), father: { id: RAVI.id } });
    await openDetails(page, RAVI.id, RAVI.fullName);
    const listed = await relatives(page);
    expect(listed).toContain("Son: Arun Mehta");
    expect(listed).toContain("Daughter: Meera Mehta");
  });
});

test.describe("AC-ft-149 | 6.6.2 | SC-33 | happy — spouses with their status", () => {
  test("AC-ft-149: Arun lists his wives; Neha lists Arun as her husband", async ({ page }) => {
    const neha = await createThroughApi(page, { fullName: "Neha Mehta", gender: "FEMALE" });
    const priya = await createThroughApi(page, { fullName: "Priya Shah", gender: "FEMALE" });
    await setSpousesThroughApi(page, ARUN.id, [
      { id: neha, status: "CURRENT" },
      { id: priya, status: "DIVORCED" },
    ]);

    await openDetails(page, ARUN.id, ARUN.fullName);
    const listed = await relatives(page);
    expect(listed).toContain("Wife (current): Neha Mehta");
    expect(listed).toContain("Wife (divorced): Priya Shah");

    await openDetails(page, neha, "Neha Mehta");
    expect(await relatives(page)).toContain("Husband (current): Arun Mehta");
  });
});

test.describe("AC-ft-189 | 2.6.4, 6.6.2 | SC-6 | edge — same-gender spouses", () => {
  test('AC-ft-189: Vikram lists "Husband (current): Dev Rao"', async ({ page }) => {
    // The link is made through the API; saving it through the form is covered by UOW-07.
    const vikram = await createThroughApi(page, { fullName: "Vikram Rao", gender: "MALE" });
    const dev = await createThroughApi(page, { fullName: "Dev Rao", gender: "MALE" });
    await setSpousesThroughApi(page, vikram, [{ id: dev, status: "CURRENT" }]);
    await openDetails(page, vikram, "Vikram Rao");
    expect(await relatives(page)).toEqual(["Husband (current): Dev Rao"]);
  });
});

test.describe("AC-ft-36 | 2.3, 6.6.1 | — | happy — paternal grandparents", () => {
  test('AC-ft-36: lists "Paternal Grandfather: Gopal Mehta" and "Paternal Grandmother: Kamala Mehta"', async ({ page }) => {
    const gopal = await createThroughApi(page, { fullName: "Gopal Mehta", gender: "MALE" });
    const kamala = await createThroughApi(page, { fullName: "Kamala Mehta", gender: "FEMALE" });
    await updateThroughApi(page, RAVI.id, parents({ id: gopal, fullName: "Gopal Mehta" }, { id: kamala, fullName: "Kamala Mehta" }));
    await updateThroughApi(page, ARUN.id, parents(RAVI, null));
    await openDetails(page, ARUN.id, ARUN.fullName);
    const listed = await relatives(page);
    expect(listed).toContain("Paternal Grandfather: Gopal Mehta");
    expect(listed).toContain("Paternal Grandmother: Kamala Mehta");
  });
});

test.describe("AC-ft-37 | 2.3, 6.6.1 | — | happy — maternal grandparents", () => {
  test('AC-ft-37: lists "Maternal Grandfather: Hari Joshi" and "Maternal Grandmother: Lata Joshi"', async ({ page }) => {
    const hari = await createThroughApi(page, { fullName: "Hari Joshi", gender: "MALE" });
    const lata = await createThroughApi(page, { fullName: "Lata Joshi", gender: "FEMALE" });
    await updateThroughApi(page, SITA.id, parents({ id: hari, fullName: "Hari Joshi" }, { id: lata, fullName: "Lata Joshi" }));
    await updateThroughApi(page, ARUN.id, parents(null, SITA));
    await openDetails(page, ARUN.id, ARUN.fullName);
    const listed = await relatives(page);
    expect(listed).toContain("Maternal Grandfather: Hari Joshi");
    expect(listed).toContain("Maternal Grandmother: Lata Joshi");
  });
});

// ---------------------------------------------------------------------------------------
// 6.6.5: order
// ---------------------------------------------------------------------------------------

test.describe("AC-ft-209 | 6.6.5 | SC-33 | happy — the order of relatives", () => {
  test("AC-ft-209: Father, Mother, spouse, siblings oldest first, then grandparents", async ({ page }) => {
    const gopal = await createThroughApi(page, { fullName: "Gopal Mehta", gender: "MALE" });
    const kamala = await createThroughApi(page, { fullName: "Kamala Mehta", gender: "FEMALE" });
    await updateThroughApi(page, RAVI.id, parents({ id: gopal, fullName: "Gopal Mehta" }, { id: kamala, fullName: "Kamala Mehta" }));
    await updateThroughApi(page, ARUN.id, parents(RAVI, SITA));
    // Kiran is created first, so a list ordered by when people were added would get it wrong.
    await createThroughApi(page, { fullName: "Kiran Mehta", gender: "MALE", birthDate: yearOnly(1985), father: { id: RAVI.id }, mother: { id: SITA.id } });
    await createThroughApi(page, { fullName: "Meera Mehta", gender: "FEMALE", birthDate: yearOnly(1983), father: { id: RAVI.id }, mother: { id: SITA.id } });
    const neha = await createThroughApi(page, { fullName: "Neha Mehta", gender: "FEMALE" });
    await setSpousesThroughApi(page, ARUN.id, [{ id: neha, status: "CURRENT" }]);

    await openDetails(page, ARUN.id, ARUN.fullName);
    expect(await relatives(page)).toEqual([
      "Father: Ravi Mehta",
      "Mother: Sita Mehta",
      "Wife (current): Neha Mehta",
      "Sister: Meera Mehta",
      "Brother: Kiran Mehta",
      "Paternal Grandfather: Gopal Mehta",
      "Paternal Grandmother: Kamala Mehta",
    ]);
  });
});

test.describe("AC-ft-211 | 6.6.5 | SC-33 | edge — spouses by marriage date", () => {
  test("AC-ft-211: Priya Shah, then Neha Mehta, then Lata Rao (no date last)", async ({ page }) => {
    const lata = await createThroughApi(page, { fullName: "Lata Rao", gender: "FEMALE" });
    const neha = await createThroughApi(page, { fullName: "Neha Mehta", gender: "FEMALE" });
    const priya = await createThroughApi(page, { fullName: "Priya Shah", gender: "FEMALE" });
    await setSpousesThroughApi(page, ARUN.id, [
      { id: lata, status: "CURRENT" },
      { id: neha, status: "CURRENT", marriageDate: yearOnly(2010) },
      { id: priya, status: "DIVORCED", marriageDate: full(1, 3, 2005) },
    ]);
    await openDetails(page, ARUN.id, ARUN.fullName);
    const wives = (await relatives(page)).filter((r) => r.startsWith("Wife"));
    expect(wives).toEqual(["Wife (divorced): Priya Shah", "Wife (current): Neha Mehta", "Wife (current): Lata Rao"]);
  });
});
