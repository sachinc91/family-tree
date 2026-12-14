// UOW-13 — Search and where the view goes
// Written test-first (2026-12-13) from Vision Doc v0.18 §14. Depth: exactly the ACs (owner).
//
// Partial coverage, finished by later units:
// - AC-ft-80 (a deleted person isn't found) and AC-ft-175 (after deleting the centered
//   person the view returns to the own record) need Delete (UOW-15) and the own record
//   (UOW-16). The server side of "never deleted people" is added with UOW-15.
// - The tree is opened centered on a person at /tree/<id> where an AC says "the tree is
//   centered on Arun", until the own record exists (UOW-16).
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, resetPeople } from "../fixtures/db.ts";
import { createThroughApi, openAddPerson, save, setSpousesThroughApi, updateThroughApi, fillName } from "../fixtures/person-form.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { allNodes, openTreeOn, treeNode } from "../fixtures/tree.ts";
import { ARUN, FORM, SEEDED_PERSON as RAVI, SITA } from "../fixtures/test-data.ts";

const SEARCH = "Search people";
const NO_PEOPLE = "No people found."; // 8.2

test.beforeEach(async ({ page }) => {
  clearSignInFailures();
  resetPeople([RAVI, ARUN, SITA]);
  await signInAsAdmin(page);
});

/** Ravi, Sita and Arun are seeded; Meera and Kiran make the five Mehtas of 8.2. */
async function theFiveMehtas(page: Page) {
  const meera = await createThroughApi(page, { fullName: "Meera Mehta", gender: "FEMALE" });
  const kiran = await createThroughApi(page, { fullName: "Kiran Mehta", gender: "MALE" });
  return { meera, kiran };
}

/** Type in the search box and wait for the results (or the "No people found." message). */
async function search(page: Page, text: string) {
  await page.getByRole("searchbox", { name: SEARCH }).fill(text);
  await expect(page.getByRole("list", { name: "Search results" }).or(page.getByText(NO_PEOPLE, { exact: true }))).toBeVisible();
}

const resultNames = (page: Page) => page.getByTestId("result-name").allTextContents();

test.describe("AC-ft-1 | 1.1, 6.7.1 | SC-1 | happy — adding a person centers the view on them", () => {
  test("AC-ft-1: Asha Rao is saved and the view centers on her node", async ({ page }) => {
    await openAddPerson(page, { signedIn: true });
    await fillName(page, "Asha Rao");
    await page.getByRole("radio", { name: "Female", exact: true }).check();
    const response = await save(page);
    expect(response.status()).toBe(201);
    const { id } = (await response.json()) as { id: string };

    await expect(page).toHaveURL(new RegExp(`/tree/${id}$`));
    await expect(treeNode(page, "Asha Rao")).toBeVisible();
    await expect(allNodes(page)).toHaveCount(1); // even with no links (6.7.1)
  });
});

test.describe("AC-ft-108 | 8.1 | SC-15 | happy — selecting a result centers the view", () => {
  test("AC-ft-108: searching Meera Mehta and selecting her centers the view on Meera", async ({ page }) => {
    const { meera } = await theFiveMehtas(page);
    await openTreeOn(page, ARUN.id);

    await search(page, "Meera Mehta");
    await page.getByRole("list", { name: "Search results" }).getByRole("button", { name: /Meera Mehta/ }).click();

    await expect(page).toHaveURL(new RegExp(`/tree/${meera}$`));
    await expect(treeNode(page, "Meera Mehta")).toBeVisible();
    await expect(treeNode(page, "Meera Mehta").getByRole("button", { name: "Collapse", exact: true })).toBeVisible(); // the center
  });
});

test.describe("AC-ft-156 | 8.2 | SC-36 | happy — any part of the name, any case", () => {
  test('AC-ft-156: searching "MEHT" lists all five', async ({ page }) => {
    await theFiveMehtas(page);
    await search(page, "MEHT");
    expect((await resultNames(page)).sort()).toEqual(["Arun Mehta", "Kiran Mehta", "Meera Mehta", "Ravi Mehta", "Sita Mehta"]);
  });
});

test.describe("AC-ft-157 | 8.2 | SC-36 | negative — no match", () => {
  test('AC-ft-157: searching "Zubin" shows "No people found."', async ({ page }) => {
    await search(page, "Zubin");
    await expect(page.getByText(NO_PEOPLE, { exact: true })).toBeVisible();
    await expect(page.getByTestId("result-name")).toHaveCount(0);
  });
});

test.describe("AC-ft-158 | 8.2 | SC-36 | happy — alphabetical order", () => {
  test('AC-ft-158: searching "Mehta" lists Arun, Kiran, Meera, Ravi, Sita', async ({ page }) => {
    await theFiveMehtas(page);
    await search(page, "Mehta");
    expect(await resultNames(page)).toEqual(["Arun Mehta", "Kiran Mehta", "Meera Mehta", "Ravi Mehta", "Sita Mehta"]);
  });
});

test.describe("AC-ft-159 | 8.2 | SC-36 | edge — spaces around the text are ignored", () => {
  test('AC-ft-159: searching "  arun  " lists Arun Mehta', async ({ page }) => {
    await search(page, "  arun  ");
    expect(await resultNames(page)).toEqual(["Arun Mehta"]);
  });
});

test.describe("8.2 — each result shows the name and the 6.2 line", () => {
  test("a living person with no birth date shows \"Age unknown\"", async ({ page }) => {
    await search(page, "Arun");
    await expect(page.getByTestId("result-line").first()).toHaveText("Age unknown");
  });
});

test.describe("AC-ft-176 | 6.7.3 | SC-41 | happy — a search result opens with one generation around it", () => {
  test("AC-ft-176: choosing Ravi shows Gopal, Kamala, Sita, Arun, Meera and Kiran", async ({ page }) => {
    const gopal = await createThroughApi(page, { fullName: "Gopal Mehta", gender: "MALE" });
    const kamala = await createThroughApi(page, { fullName: "Kamala Mehta", gender: "FEMALE" });
    await updateThroughApi(page, RAVI.id, { father: { id: gopal, fullName: "Gopal Mehta" }, mother: { id: kamala, fullName: "Kamala Mehta" } });
    const both = { father: { id: RAVI.id, fullName: RAVI.fullName }, mother: { id: SITA.id, fullName: SITA.fullName } };
    await updateThroughApi(page, ARUN.id, both);
    await createThroughApi(page, { fullName: "Meera Mehta", gender: "FEMALE", father: { id: RAVI.id }, mother: { id: SITA.id } });
    await createThroughApi(page, { fullName: "Kiran Mehta", gender: "MALE", father: { id: RAVI.id }, mother: { id: SITA.id } });
    await setSpousesThroughApi(page, RAVI.id, [{ id: SITA.id, status: "CURRENT" }]);
    await openTreeOn(page, ARUN.id); // Given the tree is centered on Arun

    await search(page, "Ravi Mehta");
    await page.getByRole("list", { name: "Search results" }).getByRole("button", { name: /avatar Ravi( Gopal)? Mehta/ }).click();

    for (const name of ["Ravi Mehta", "Gopal Mehta", "Kamala Mehta", "Sita Mehta", "Arun Mehta", "Meera Mehta", "Kiran Mehta"]) {
      await expect(treeNode(page, name)).toHaveCount(1);
    }
    await expect(allNodes(page)).toHaveCount(7);
  });
});
