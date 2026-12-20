// UOW-27 — "Add family": quick ancestors and quick children (Owner, 2026-12-20)
// Ancestors: only for someone with no father; names one per line, the father first, the surname
// taken from the person. Children: first name and gender each, the other parent one of the spouses.
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, readPersonRow, resetPeople } from "../fixtures/db.ts";
import { setSpousesThroughApi, stored, updateThroughApi } from "../fixtures/person-form.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { ARUN, SEEDED_PERSON as RAVI, SITA } from "../fixtures/test-data.ts";

test.beforeEach(async ({ page }) => {
  clearSignInFailures();
  resetPeople([RAVI, ARUN, SITA]);
  await signInAsAdmin(page);
});

async function openAddFamily(page: Page, id: string) {
  await page.goto(`/people/${id}`);
  await page.getByRole("button", { name: "Add family" }).click();
  return page.getByRole("dialog", { name: /^Add family of/ });
}

/** Walks up the father line from a person, returning each ancestor's id. */
function fatherLine(id: string): string[] {
  const line: string[] = [];
  let at = readPersonRow(id)?.father_id ?? null;
  while (at) {
    line.push(at);
    at = readPersonRow(at)?.father_id ?? null;
  }
  return line;
}

test.describe("Add family — ancestors", () => {
  test("three names become the father line, each Male with the person's surname", async ({ page }) => {
    const dialog = await openAddFamily(page, RAVI.id);
    await expect(dialog.getByRole("tab", { name: "Ancestors" })).toHaveAttribute("aria-selected", "true");
    await dialog.getByLabel("Names, one per line, starting with the father").fill("Mohan\nKeshav\nVinayak");

    const preview = dialog.getByRole("list", { name: "Ancestors to add" }).getByRole("listitem");
    await expect(preview).toHaveCount(3);
    await expect(preview.nth(0)).toContainText("Father");
    await expect(preview.nth(1)).toContainText("Grandfather");
    await expect(preview.nth(2)).toContainText("Great-grandfather");
    await expect(preview.nth(2)).toContainText("Vinayak Mehta");

    await dialog.getByRole("button", { name: "Save 3 people" }).click();
    await expect(page.getByRole("status")).toHaveText("Added 3 people.");

    const line = fatherLine(RAVI.id);
    expect(line).toHaveLength(3);
    const people = await Promise.all(line.map((id) => stored(page, id)));
    expect(people.map((p) => [p.firstName, p.lastName, p.gender])).toEqual([
      ["Mohan", "Mehta", "MALE"],
      ["Keshav", "Mehta", "MALE"],
      ["Vinayak", "Mehta", "MALE"],
    ]);
    // The father may be alive; from the grandfather up they start as deceased.
    expect(people.map((p) => p.status)).toEqual(["ALIVE", "DECEASED", "DECEASED"]);
    // The middle name now follows the new father.
    expect(readPersonRow(RAVI.id)?.full_name).toBe("Ravi Mohan Mehta");
  });

  test("a line with two words keeps its own surname", async ({ page }) => {
    const dialog = await openAddFamily(page, RAVI.id);
    await dialog.getByLabel("Names, one per line, starting with the father").fill("Mohan\nKeshav Patil");
    await dialog.getByRole("button", { name: "Save 2 people" }).click();
    await expect(page.getByRole("status")).toHaveText("Added 2 people.");
    const [, grandfather] = fatherLine(RAVI.id);
    expect((await stored(page, grandfather!)).lastName).toBe("Patil");
  });

  test("someone with a father can't have ancestors added: the tab says why, and the API refuses", async ({ page }) => {
    await updateThroughApi(page, RAVI.id, { father: { id: ARUN.id, fullName: "" } });
    const dialog = await openAddFamily(page, RAVI.id);
    // It opens on Children, since Ancestors can't be used here.
    await expect(dialog.getByRole("tab", { name: "Children" })).toHaveAttribute("aria-selected", "true");
    await dialog.getByRole("tab", { name: "Ancestors" }).click();
    await expect(dialog.getByText(/already has a father/)).toBeVisible();
    await expect(dialog.getByLabel("Names, one per line, starting with the father")).toHaveCount(0);

    const response = await page.request.post(`/api/people/${RAVI.id}/ancestors`, { data: { ancestors: [{ firstName: "Mohan", lastName: "Mehta" }] } });
    expect(response.status()).toBe(409);
    expect(readPersonRow(RAVI.id)?.father_id).toBe(ARUN.id);
  });

  test("someone with a mother but no father can have ancestors; the mother is left as she is", async ({ page }) => {
    await updateThroughApi(page, ARUN.id, { mother: { id: SITA.id, fullName: "" } });
    const dialog = await openAddFamily(page, ARUN.id);
    await dialog.getByLabel("Names, one per line, starting with the father").fill("Mohan");
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("status")).toHaveText("Added 1 person.");
    expect(readPersonRow(ARUN.id)?.mother_id).toBe(SITA.id);
    expect(fatherLine(ARUN.id)).toHaveLength(1);
  });
});

test.describe("Add family — children", () => {
  test("two children by name and gender, with the current wife as mother", async ({ page }) => {
    await setSpousesThroughApi(page, RAVI.id, [{ id: SITA.id, status: "CURRENT" }]);
    const dialog = await openAddFamily(page, RAVI.id);
    await dialog.getByRole("tab", { name: "Children" }).click();
    await expect(dialog.getByLabel("Mother")).toHaveValue(SITA.id);

    await dialog.getByLabel("Child 1 first name").fill("Om");
    await dialog.getByLabel("Child 1 first name").press("Enter"); // the next box opens and takes the typing
    await page.keyboard.type("Tara");
    await dialog.getByRole("radiogroup", { name: "Child 1 gender" }).getByLabel("Male", { exact: true }).check();
    await dialog.getByRole("radiogroup", { name: "Child 2 gender" }).getByLabel("Female", { exact: true }).check();
    await dialog.getByRole("button", { name: "Save 2 children" }).click();
    await expect(page.getByRole("status")).toHaveText("Added 2 people.");

    const relatives = await (await page.request.get(`/api/people/${RAVI.id}`)).json();
    const children = (relatives.relatives as { label: string; id: string }[]).filter((r) => r.label === "Son" || r.label === "Daughter");
    expect(children).toHaveLength(2);
    for (const child of children) {
      const row = readPersonRow(child.id)!;
      expect([row.father_id, row.mother_id]).toEqual([RAVI.id, SITA.id]);
    }
    const people = await Promise.all(children.map((c) => stored(page, c.id)));
    expect(people.map((p) => [p.firstName, p.lastName, p.gender]).sort()).toEqual([
      ["Om", "Mehta", "MALE"],
      ["Tara", "Mehta", "FEMALE"],
    ]);
  });

  test("a child without a gender is refused on the screen and nothing is saved", async ({ page }) => {
    const dialog = await openAddFamily(page, RAVI.id);
    await dialog.getByRole("tab", { name: "Children" }).click();
    await dialog.getByLabel("Child 1 first name").fill("Om");
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(dialog.getByRole("alert")).toHaveText("Choose Male or Female for Om.");
    const relatives = await (await page.request.get(`/api/people/${RAVI.id}`)).json();
    expect(relatives.relatives).toEqual([]);
  });

  test("the API refuses another parent who isn't a spouse", async ({ page }) => {
    const response = await page.request.post(`/api/people/${RAVI.id}/children`, {
      data: { otherParentId: SITA.id, children: [{ firstName: "Om", lastName: "Mehta", gender: "MALE" }] },
    });
    expect(response.status()).toBe(422);
  });
});
