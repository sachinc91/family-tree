// First and last name, and the worked-out middle name (Owner, 2026-12-14). Not yet in the
// Vision Doc, so these carry no AC ids.
import { expect, test } from "@playwright/test";
import { clearSignInFailures, resetPeople } from "../fixtures/db.ts";
import {
  createThroughApi,
  fillName,
  firstNameBox,
  lastNameBox,
  openAddPerson,
  parentField,
  setSpousesThroughApi,
  updateThroughApi,
} from "../fixtures/person-form.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { ARUN, FORM, PERSON_MESSAGES, SEEDED_PERSON as RAVI, SITA } from "../fixtures/test-data.ts";

test.beforeEach(async ({ page }) => {
  clearSignInFailures();
  resetPeople([RAVI, ARUN, SITA]);
  await signInAsAdmin(page);
});

/** The full name exactly as the site has it, middle name included. */
const fullName = async (page: Parameters<typeof signInAsAdmin>[0], id: string) =>
  ((await (await page.request.get(`/api/people/${id}`)).json()) as { fullName: string }).fullName;

test.describe("the middle name", () => {
  test("is the father's first name, and follows him when he is renamed, removed or deleted", async ({ page }) => {
    expect(await fullName(page, ARUN.id)).toBe("Arun Mehta"); // no father, no middle name
    await updateThroughApi(page, ARUN.id, { father: { id: RAVI.id, fullName: "" } });
    expect(await fullName(page, ARUN.id)).toBe("Arun Ravi Mehta");

    await updateThroughApi(page, RAVI.id, { fullName: "Ravindra Mehta" });
    expect(await fullName(page, ARUN.id)).toBe("Arun Ravindra Mehta");

    await updateThroughApi(page, ARUN.id, { father: null });
    expect(await fullName(page, ARUN.id)).toBe("Arun Mehta");

    await updateThroughApi(page, ARUN.id, { father: { id: RAVI.id, fullName: "" } });
    expect((await page.request.delete(`/api/people/${RAVI.id}`, { data: { answer: "shaktiman" } })).status()).toBe(204);
    expect(await fullName(page, ARUN.id)).toBe("Arun Mehta");
  });

  test("is a married woman's husband's first name, and her father's again after a divorce", async ({ page }) => {
    await updateThroughApi(page, SITA.id, { father: { id: RAVI.id, fullName: "" } });
    expect(await fullName(page, SITA.id)).toBe("Sita Ravi Mehta");

    await setSpousesThroughApi(page, ARUN.id, [{ id: SITA.id, status: "CURRENT" }]);
    expect(await fullName(page, SITA.id)).toBe("Sita Arun Mehta");
    expect(await fullName(page, ARUN.id)).toBe("Arun Mehta"); // a wife gives no middle name

    await setSpousesThroughApi(page, ARUN.id, [{ id: SITA.id, status: "DIVORCED" }]);
    expect(await fullName(page, SITA.id)).toBe("Sita Ravi Mehta");
  });

  test("is skipped over when searching by first and last name", async ({ page }) => {
    await updateThroughApi(page, ARUN.id, { father: { id: RAVI.id, fullName: "" } });
    const response = await page.request.get("/api/people?search=arun%20mehta");
    expect(((await response.json()) as { fullName: string }[]).map((p) => p.fullName)).toEqual(["Arun Ravi Mehta"]);
  });
});

test.describe("the form", () => {
  test("a last name is required", async ({ page }) => {
    await openAddPerson(page, { signedIn: true });
    await fillName(page, "Asha");
    await page.getByRole("radio", { name: FORM.female, exact: true }).check();
    await page.getByRole("button", { name: FORM.save }).click();
    await expect(page.getByText(PERSON_MESSAGES.noLastName, { exact: true })).toBeVisible();
  });

  test("picking a father fills an empty last name, and a typed one is left alone", async ({ page }) => {
    await openAddPerson(page, { signedIn: true });
    const pickRavi = async () => {
      await parentField(page, FORM.father).getByLabel(FORM.pickerSearch).fill("Ravi");
      await parentField(page, FORM.father).getByRole("button", { name: /^Ravi Mehta/ }).click();
    };
    const removeFather = () => parentField(page, FORM.father).getByRole("button", { name: FORM.removeLink }).click();

    await pickRavi();
    await expect(lastNameBox(page)).toHaveValue("Mehta");
    await removeFather();
    await expect(lastNameBox(page)).toHaveValue("");

    await lastNameBox(page).fill("Shah");
    await pickRavi();
    await expect(lastNameBox(page)).toHaveValue("Shah");
  });

  test("typing a new father's last name fills the child's", async ({ page }) => {
    await openAddPerson(page, { signedIn: true });
    const father = parentField(page, FORM.father);
    await father.getByRole("button", { name: FORM.createNewPerson }).click();
    await father.getByLabel(FORM.newPersonLastName).pressSequentially("Joshi");
    await expect(lastNameBox(page)).toHaveValue("Joshi");
  });
});

test("names show in title case, and stay as typed in the boxes", async ({ page }) => {
  const id = await createThroughApi(page, { fullName: "asha JOSHI", gender: "FEMALE" });
  expect(await fullName(page, id)).toBe("Asha Joshi");
  await page.goto(`/tree/${id}`);
  await expect(page.getByRole("group", { name: "Asha Joshi", exact: true })).toBeVisible();
  await page.goto(FORM.editPath(id));
  await expect(firstNameBox(page)).toHaveValue("asha");

  const mixed = await createThroughApi(page, { fullName: "anne-marie McDonald", gender: "FEMALE" });
  expect(await fullName(page, mixed)).toBe("Anne-Marie McDonald");
});

test("a new child of an existing father is saved with his name in the middle", async ({ page }) => {
  const id = await createThroughApi(page, { fullName: "Meera Mehta", gender: "FEMALE", father: { id: RAVI.id } });
  expect(await fullName(page, id)).toBe("Meera Ravi Mehta");
});
