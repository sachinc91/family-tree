// UOW-10 — Tree data and node display
// Written test-first (2026-12-13) from Vision Doc v0.18 §14, before any implementation.
// Depth: exactly the ACs (owner, 2026-12-13); independent outcomes are split (a / b).
//
// Partial coverage, finished by later units:
// - "The tree opens on the admin's own record after sign-in" (AC-ft-86) needs the own
//   record, which arrives with UOW-16. Here the tree is opened centered on Arun at
//   /tree/<id>; UOW-16 adds the sign-in half.
// - "The admin expands X" (AC-ft-34, 35, 38, 39): the expand button's behaviour is UOW-11.
//   The centered person starts expanded (6.3.5) and shows one generation around them
//   (6.1), so here X is the centered person; UOW-11 covers pressing expand on another node.
// - "X's full record opens" (AC-ft-98): the full record screen is UOW-12. Here the check
//   is that View details opens X's record page; UOW-12 checks what that page shows.
// - The node's photo (6.2) arrives with UOW-17/18; until then every node has the avatar.
//
// "Today" is the date on the admin's device (2.9.5), so the age tests fix the browser clock.
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, resetPeople } from "../fixtures/db.ts";
import { createThroughApi, setSpousesThroughApi, updateThroughApi, type PartialDate } from "../fixtures/person-form.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { allNodes, openTreeOn, spouseLineBetween, treeLine, treeNode } from "../fixtures/tree.ts";
import { ARUN, SEEDED_PERSON as RAVI, SITA, TREE } from "../fixtures/test-data.ts";

test.beforeEach(async ({ page }) => {
  clearSignInFailures();
  resetPeople([RAVI, ARUN, SITA]);
  await signInAsAdmin(page);
});

const full = (day: number, month: number, year: number): PartialDate => ({ year, month, day });
const yearOnly = (year: number): PartialDate => ({ year, month: null, day: null });

/** Today on the admin's device is 13/12/2026 (midday, local time). */
async function todayIs13Dec2026(page: Page) {
  await page.clock.setFixedTime(new Date(2026, 11, 13, 12, 0, 0));
}

/** Arun's parents are Ravi and Sita. */
async function arunsParentsAreRaviAndSita(page: Page) {
  await updateThroughApi(page, ARUN.id, { father: { id: RAVI.id, fullName: RAVI.fullName }, mother: { id: SITA.id, fullName: SITA.fullName } });
}

// ---------------------------------------------------------------------------------------
// 2.2–2.5: relatives worked out on read
// ---------------------------------------------------------------------------------------

test.describe("AC-ft-34 | 2.2 | SC-5 | happy — a full sibling is worked out", () => {
  test("AC-ft-34: Meera is shown as Arun's sibling", async ({ page }) => {
    // Given Arun and Meera both have father Ravi and mother Sita, and no sibling was entered by hand.
    await arunsParentsAreRaviAndSita(page);
    await createThroughApi(page, { fullName: "Meera Mehta", gender: "FEMALE", father: { id: RAVI.id }, mother: { id: SITA.id } });

    // When the tree shows Arun with one generation around him.
    await openTreeOn(page, ARUN.id);

    // Then Meera is drawn as a child of the same parents as Arun.
    await expect(treeNode(page, "Meera Mehta")).toBeVisible();
    await expect(treeLine(page, TREE.parentLine(RAVI.fullName, "father", "Meera Mehta"))).toHaveCount(1);
    await expect(treeLine(page, TREE.parentLine(SITA.fullName, "mother", "Meera Mehta"))).toHaveCount(1);
  });
});

test.describe("AC-ft-35 | 2.2 | SC-5 | edge — a half-sibling through one parent", () => {
  test("AC-ft-35: Kiran is shown as Arun's sibling", async ({ page }) => {
    // Given Arun has father Ravi and mother Sita; Kiran has father Ravi and no mother.
    await arunsParentsAreRaviAndSita(page);
    await createThroughApi(page, { fullName: "Kiran Mehta", gender: "MALE", father: { id: RAVI.id } });

    await openTreeOn(page, ARUN.id);

    await expect(treeNode(page, "Kiran Mehta")).toBeVisible();
    await expect(treeLine(page, TREE.parentLine(RAVI.fullName, "father", "Kiran Mehta"))).toHaveCount(1);
  });
});

test.describe("AC-ft-38 | 2.4 | SC-5 | happy — a child is worked out", () => {
  test("AC-ft-38: Arun is shown as Ravi's child", async ({ page }) => {
    // Given Arun's father is Ravi, and no child was entered on Ravi's record by hand.
    await updateThroughApi(page, ARUN.id, { father: { id: RAVI.id, fullName: RAVI.fullName } });

    await openTreeOn(page, RAVI.id);

    await expect(treeNode(page, ARUN.fullName)).toBeVisible();
    await expect(treeLine(page, TREE.parentLine(RAVI.fullName, "father", ARUN.fullName))).toHaveCount(1);
  });
});

test.describe("AC-ft-39 | 2.5 | SC-5 | negative — an unknown parent leaves that side empty", () => {
  test("AC-ft-39: no father node and no placeholder person appear", async ({ page }) => {
    // Given Arun has mother Sita and no father.
    await updateThroughApi(page, ARUN.id, { mother: { id: SITA.id, fullName: SITA.fullName } });

    await openTreeOn(page, ARUN.id);
    await expect(treeNode(page, SITA.fullName)).toBeVisible();

    // Only Arun and Sita are drawn: nothing on the father's side, no "unknown" person.
    await expect(allNodes(page)).toHaveCount(2);
    await expect(treeNode(page, RAVI.fullName)).toHaveCount(0);
  });
});

// ---------------------------------------------------------------------------------------
// 6.1: the tree centered on a person, one generation around them
// ---------------------------------------------------------------------------------------

test.describe("AC-ft-86 | 6.1 | SC-13 | happy — the tree opens centered on Arun", () => {
  test.beforeEach(async ({ page }) => {
    // Given Arun has parents, a spouse, siblings and a child.
    await arunsParentsAreRaviAndSita(page);
    await createThroughApi(page, { fullName: "Meera Mehta", gender: "FEMALE", father: { id: RAVI.id }, mother: { id: SITA.id } });
    const priya = await createThroughApi(page, { fullName: "Priya Mehta", gender: "FEMALE" });
    await setSpousesThroughApi(page, ARUN.id, [{ id: priya, status: "CURRENT" }]);
    await createThroughApi(page, { fullName: "Dev Mehta", gender: "MALE", father: { id: ARUN.id }, mother: { id: priya } });
    await openTreeOn(page, ARUN.id);
  });

  test("AC-ft-86a: the view is centered on Arun", async ({ page }) => {
    await expect(treeNode(page, ARUN.fullName)).toBeVisible();
    // The view moves onto Arun once the nodes are measured, so wait for it to settle.
    await expect(async () => {
      const canvas = await page.getByRole("region", { name: TREE.canvas }).boundingBox();
      const arun = await treeNode(page, ARUN.fullName).boundingBox();
      expect(canvas && arun).toBeTruthy();
      const middle = (b: { x: number; width: number; y: number; height: number }) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
      expect(Math.abs(middle(arun!).x - middle(canvas!).x)).toBeLessThan(40);
      expect(Math.abs(middle(arun!).y - middle(canvas!).y)).toBeLessThan(40);
    }).toPass();
  });

  test("AC-ft-86b: his parents, spouse, siblings and child are shown", async ({ page }) => {
    for (const name of [ARUN.fullName, RAVI.fullName, SITA.fullName, "Priya Mehta", "Meera Mehta", "Dev Mehta"]) {
      await expect(treeNode(page, name)).toBeVisible();
    }
    await expect(allNodes(page)).toHaveCount(6);
    await expect(spouseLineBetween(page, ARUN.fullName, "Priya Mehta")).toHaveCount(1);
    await expect(treeLine(page, TREE.parentLine(ARUN.fullName, "father", "Dev Mehta"))).toHaveCount(1);
  });
});

// ---------------------------------------------------------------------------------------
// 6.2: the line under the name, exactly as written
// ---------------------------------------------------------------------------------------

async function ashaNodeShows(page: Page, asha: Record<string, unknown>, line: string) {
  await todayIs13Dec2026(page);
  const id = await createThroughApi(page, { fullName: "Asha Rao", gender: "FEMALE", ...asha });
  await openTreeOn(page, id);
  const node = treeNode(page, "Asha Rao");
  await expect(node.getByText(line, { exact: true })).toBeVisible();
  // Exactly that line: the node shows the name and this line, nothing more (no "c." marker).
  await expect(node.getByTestId("node-line")).toHaveText(line);
}

test.describe("AC-ft-87 | 6.2.1 | SC-2 | happy — age of a living person", () => {
  test('AC-ft-87: born 15/06/1950 shows "Age 76"', async ({ page }) => {
    await ashaNodeShows(page, { birthDate: full(15, 6, 1950) }, "Age 76");
  });
});

test.describe("AC-ft-88 | 6.2.1 | SC-2 | edge — the birthday is tomorrow", () => {
  test('AC-ft-88: born 14/12/1950 shows "Age 75"', async ({ page }) => {
    await ashaNodeShows(page, { birthDate: full(14, 12, 1950) }, "Age 75");
  });
});

test.describe("AC-ft-89 | 6.2.1 | SC-2 | edge — year-only birth date", () => {
  test('AC-ft-89: born "1983" shows "Age 43" with no marker', async ({ page }) => {
    await todayIs13Dec2026(page);
    const id = await createThroughApi(page, { fullName: "Meera Mehta", gender: "FEMALE", birthDate: yearOnly(1983) });
    await openTreeOn(page, id);
    await expect(treeNode(page, "Meera Mehta").getByTestId("node-line")).toHaveText("Age 43");
  });
});

test.describe("AC-ft-90 | 6.2.2 | SC-2 | happy — deceased with both dates", () => {
  test('AC-ft-90: born 15/06/1932, died 02/03/1998 shows "1932 – 1998"', async ({ page }) => {
    await ashaNodeShows(page, { status: "DECEASED", birthDate: full(15, 6, 1932), deathDate: full(2, 3, 1998) }, "1932 – 1998");
  });
});

test.describe("AC-ft-207 | 6.2.2 | SC-2 | edge — deceased with year-only dates", () => {
  test('AC-ft-207: born "1932", died "1998" shows "1932 – 1998" with no marker', async ({ page }) => {
    await ashaNodeShows(page, { status: "DECEASED", birthDate: yearOnly(1932), deathDate: yearOnly(1998) }, "1932 – 1998");
  });
});

test.describe("AC-ft-91 | 6.2.4 | SC-2 | edge — deceased, birth date unknown", () => {
  test('AC-ft-91: died "1998" shows "? – 1998"', async ({ page }) => {
    await ashaNodeShows(page, { status: "DECEASED", deathDate: yearOnly(1998) }, "? – 1998");
  });
});

test.describe("AC-ft-92 | 6.2.4 | SC-2 | edge — deceased, death date unknown", () => {
  test('AC-ft-92: born "1932" shows "1932 – ?"', async ({ page }) => {
    await ashaNodeShows(page, { status: "DECEASED", birthDate: yearOnly(1932) }, "1932 – ?");
  });
});

test.describe("AC-ft-93 | 6.2.5 | SC-2 | edge — deceased, both dates unknown", () => {
  test('AC-ft-93: shows "Deceased"', async ({ page }) => {
    await ashaNodeShows(page, { status: "DECEASED" }, "Deceased");
  });
});

test.describe("AC-ft-94 | 6.2.3 | SC-2 | edge — alive, no birth date", () => {
  test('AC-ft-94: shows "Age unknown"', async ({ page }) => {
    await ashaNodeShows(page, {}, "Age unknown");
  });
});

// ---------------------------------------------------------------------------------------
// 6.4: "View details", and nothing else on a node does anything
// ---------------------------------------------------------------------------------------

test.describe("AC-ft-98 | 6.4 | SC-33 | happy — View details opens the full record", () => {
  test("AC-ft-98: pressing View details on Arun's node opens Arun's record", async ({ page }) => {
    await openTreeOn(page, ARUN.id);
    await treeNode(page, ARUN.fullName).getByRole("button", { name: TREE.viewDetails, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/people/${ARUN.id}$`));
    await expect(page.getByRole("heading", { name: ARUN.fullName, exact: true })).toBeVisible();
  });
});

test.describe("AC-ft-147 | 6.4 | SC-33 | negative — clicking elsewhere on a node", () => {
  test("AC-ft-147: clicking Ravi's photo and name does nothing", async ({ page }) => {
    // Given the tree is showing Ravi's node, as Arun's father. Ravi's own father Gopal is
    // not on screen, so expanding Ravi would add a node.
    const gopal = await createThroughApi(page, { fullName: "Gopal Mehta", gender: "MALE" });
    await updateThroughApi(page, RAVI.id, { father: { id: gopal, fullName: "Gopal Mehta" } });
    await updateThroughApi(page, ARUN.id, { father: { id: RAVI.id, fullName: RAVI.fullName } });
    await openTreeOn(page, ARUN.id);
    const ravi = treeNode(page, RAVI.fullName);
    await expect(ravi).toBeVisible();
    const url = page.url();
    const before = await allNodes(page).count();

    await ravi.getByRole("img").click();
    await ravi.getByText(RAVI.fullName, { exact: true }).click();

    // No record opens and nothing expands.
    await expect(page).toHaveURL(url);
    await expect(allNodes(page)).toHaveCount(before);
  });
});
