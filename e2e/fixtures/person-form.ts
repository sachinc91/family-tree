// Helpers for the Add / Edit person form (§8.1), shared by the specs from UOW-05 on.
import { expect, type Page } from "@playwright/test";
import { signInAsAdmin } from "./session.ts";
import { FORM } from "./test-data.ts";

export type PartialDate = { year: number; month: number | null; day: number | null };

/** §11 Person as the API returns it (the fields the tests read). */
export type StoredPerson = {
  id: string;
  fullName: string;
  gender: "MALE" | "FEMALE";
  status: "ALIVE" | "DECEASED";
  birthDate: PartialDate | null;
  deathDate: PartialDate | null;
  contactNumber: string | null;
  alternateContactNumber: string | null;
  homeAddress: string | null;
  mapLink: string | null;
  story: string | null;
  storyShortened?: boolean;
  father: { id: string; fullName: string } | null;
  mother: { id: string; fullName: string } | null;
};

/** Any alert() from typed markup would open a dialog; record them so a test can fail on one. */
export function watchDialogs(page: Page): string[] {
  const opened: string[] = [];
  page.on("dialog", async (dialog) => {
    opened.push(dialog.message());
    await dialog.dismiss();
  });
  return opened;
}

export async function openAddPerson(page: Page, { signedIn = false } = {}) {
  if (!signedIn) await signInAsAdmin(page);
  await page.getByRole("button", { name: FORM.addPersonButton }).click();
  await expect(page.getByLabel(FORM.fullName)).toBeVisible();
}

/** "X's record is open for editing" (Edit opens from View details in UOW-12; its address until then). */
export async function openEdit(page: Page, id: string, fullName: string, { signedIn = false } = {}) {
  if (!signedIn) await signInAsAdmin(page);
  await page.goto(FORM.editPath(id));
  await expect(page.getByLabel(FORM.fullName)).toHaveValue(fullName);
}

/** Press Save and wait for the API's answer (§11 POST / PUT /api/people), whatever it is. */
export async function save(page: Page) {
  const answered = page.waitForResponse(
    (r) => /\/api\/people(\/[^/]+)?$/.test(new URL(r.url()).pathname) && ["POST", "PUT"].includes(r.request().method()),
  );
  await page.getByRole("button", { name: FORM.save }).click();
  return answered;
}

/** Save a new person and return the id the API gave them. */
export async function saveNew(page: Page): Promise<string> {
  const response = await save(page);
  expect(response.status()).toBe(201);
  return ((await response.json()) as { id: string }).id;
}

export async function stored(page: Page, id: string): Promise<StoredPerson> {
  const response = await page.request.get(`/api/people/${id}`);
  expect(response.status()).toBe(200);
  return (await response.json()) as StoredPerson;
}

export function dateBoxes(page: Page, which: string) {
  const group = page.getByRole("group", { name: which });
  return {
    group,
    day: group.getByLabel(FORM.day),
    month: group.getByLabel(FORM.month),
    year: group.getByLabel(FORM.year),
  };
}

/** Type a date into the three boxes (§8.3); leave day and month out for a year-only date. */
export async function fillDate(page: Page, which: string, date: { day?: number; month?: number; year: number }) {
  const boxes = dateBoxes(page, which);
  await boxes.day.fill(date.day === undefined ? "" : String(date.day));
  await boxes.month.fill(date.month === undefined ? "" : String(date.month));
  await boxes.year.fill(String(date.year));
}

/**
 * Give a person extra fields through the API, standing in for an earlier save
 * (the "Given" of an AC). It sends the full record back, as the form does.
 */
export async function updateThroughApi(page: Page, id: string, changes: Partial<StoredPerson>) {
  const current = await stored(page, id);
  const response = await page.request.put(`/api/people/${id}`, { data: { ...current, ...changes } });
  expect(response.status(), await response.text()).toBe(200);
}

/** Create a person through the API (the "Given" of an AC); returns their id. */
export async function createThroughApi(
  page: Page,
  person: { fullName: string; gender: "MALE" | "FEMALE" } & Record<string, unknown>,
): Promise<string> {
  const response = await page.request.post("/api/people", { data: person });
  expect(response.status(), await response.text()).toBe(201);
  return ((await response.json()) as { id: string }).id;
}

/** The Father or Mother part of the form (§8.1). */
export function parentField(page: Page, which: string) {
  return page.getByRole("group", { name: which, exact: true });
}

/** Pick an existing person as father or mother through the picker (3.1, 3.7). */
export async function pickParent(page: Page, which: string, fullName: string) {
  const field = parentField(page, which);
  await field.getByLabel(FORM.pickerSearch).fill(fullName);
  await field.getByRole("button", { name: fullName, exact: true }).click();
  await expect(field.getByText(fullName, { exact: true })).toBeVisible();
}

/** Full-name search through the API (§11 GET /api/people?search=), as "found by search". */
export async function searchNames(page: Page, text: string): Promise<string[]> {
  const response = await page.request.get(`/api/people?search=${encodeURIComponent(text)}`);
  expect(response.status()).toBe(200);
  return ((await response.json()) as { fullName: string }[]).map((p) => p.fullName);
}
