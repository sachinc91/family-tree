// UOW-16 — First login and the admin's own record
// Written test-first (2026-12-13) from Vision Doc v0.18 §14. Depth: exactly the ACs (owner).
// Also finishes the sign-in halves of AC-ft-86 and AC-ft-199, and AC-ft-146 / AC-ft-175.
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, readOwnPersonId, resetPeople, setOwnPersonId } from "../fixtures/db.ts";
import { createThroughApi, updateThroughApi, fillName } from "../fixtures/person-form.ts";
import { signIn, signInAsAdmin, signInAsAdminWithoutScreen } from "../fixtures/session.ts";
import { allNodes, openTreeOn, treeNode } from "../fixtures/tree.ts";
import { ADMIN, ARUN, FORM, SEEDED_PERSON as RAVI, SITA } from "../fixtures/test-data.ts";

const HEADING = "Who are you in this tree?"; // 7.1
const EMPTY = "Your family tree is empty. Add yourself as the first person."; // 7.2

test.beforeEach(() => {
  clearSignInFailures();
});

function prompt(page: Page) {
  return page.getByRole("heading", { name: HEADING });
}

async function createMyRecord(page: Page, name: string) {
  await page.getByRole("button", { name: "Create my record" }).click();
  await fillName(page, name);
  await page.getByRole("radio", { name: FORM.female, exact: true }).check();
  const answered = page.waitForResponse((r) => r.url().endsWith("/api/people") && r.request().method() === "POST");
  await page.getByRole("button", { name: FORM.save }).click();
  expect((await answered).status()).toBe(201);
}

test.describe("7.1 first login", () => {
  test("AC-ft-106: pick Arun, sign out and back in → the tree opens centered on Arun", async ({ page }) => {
    resetPeople([RAVI, ARUN]);
    setOwnPersonId(null);
    await signInAsAdminWithoutScreen(page);
    await page.goto("/");
    await expect(prompt(page)).toBeVisible();
    await page.getByLabel("Search people").fill("Arun");
    await page.getByTestId("result-name").filter({ hasText: "Arun Mehta" }).click();
    await expect(treeNode(page, ARUN.fullName)).toBeVisible();
    expect(readOwnPersonId()).toBe(ARUN.id);
    await page.getByRole("button", { name: "Sign out" }).click();
    await signIn(page, ADMIN.username, ADMIN.password);
    await expect(prompt(page)).toHaveCount(0);
    await expect(treeNode(page, ARUN.fullName)).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });

  test("AC-ft-107: create Asha Rao → the tree opens centered on her", async ({ page }) => {
    resetPeople([RAVI]);
    setOwnPersonId(null);
    await signInAsAdminWithoutScreen(page);
    await page.goto("/");
    await createMyRecord(page, "Asha Rao");
    await expect(treeNode(page, "Asha Rao")).toBeVisible();
    await expect(allNodes(page)).toHaveCount(1);
    expect(readOwnPersonId()).not.toBeNull();
  });

  test("AC-ft-150: the prompt can't be skipped; the tree isn't shown", async ({ page }) => {
    resetPeople([RAVI, ARUN]);
    setOwnPersonId(null);
    await signInAsAdminWithoutScreen(page);
    await page.goto("/");
    await expect(prompt(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await page.goto(`/tree/${ARUN.id}`);
    await expect(prompt(page)).toBeVisible();
    await expect(page.getByRole("region", { name: "Family tree" })).toHaveCount(0);
    await expect(allNodes(page)).toHaveCount(0);
  });

  test("AC-ft-81: a deleted person isn't offered", async ({ page }) => {
    resetPeople([RAVI, ARUN]);
    const kiranId = await (async () => {
      await signInAsAdmin(page);
      return createThroughApi(page, { fullName: "Kiran Mehta", gender: "MALE" });
    })();
    await page.request.delete(`/api/people/${kiranId}`, { data: { answer: "shaktiman" } });
    setOwnPersonId(null);
    await page.goto("/");
    await expect(prompt(page)).toBeVisible();
    await page.getByLabel("Search people").fill("Mehta");
    await expect(page.getByTestId("result-name").filter({ hasText: "Arun Mehta" })).toBeVisible();
    await expect(page.getByTestId("result-name").filter({ hasText: "Kiran" })).toHaveCount(0);
  });
});

test.describe("7.2 empty tree", () => {
  test("AC-ft-151: only 'create' is offered, with the empty-tree message", async ({ page }) => {
    resetPeople([]);
    await signInAsAdminWithoutScreen(page);
    await page.goto("/");
    await expect(prompt(page)).toBeVisible();
    await expect(page.getByText(EMPTY)).toBeVisible();
    await expect(page.getByLabel("Search people")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Create my record" })).toBeVisible();
  });

  test("AC-ft-152: create Asha Rao → the tree opens centered on her", async ({ page }) => {
    resetPeople([]);
    await signInAsAdminWithoutScreen(page);
    await page.goto("/");
    await createMyRecord(page, "Asha Rao");
    await expect(treeNode(page, "Asha Rao")).toBeVisible();
  });
});

test.describe("6.1 the tree opens on the own record", () => {
  async function arunWithFamily(page: Page) {
    resetPeople([RAVI, ARUN, SITA]);
    await signInAsAdmin(page);
    await updateThroughApi(page, ARUN.id, { father: { id: RAVI.id, fullName: RAVI.fullName } });
    setOwnPersonId(ARUN.id);
  }

  test("AC-ft-86 and AC-ft-199: signing in opens the tree on Arun, button '−'", async ({ page }) => {
    await arunWithFamily(page);
    await page.goto("/");
    await signInAsAdminWithoutScreen(page);
    await page.goto("/");
    await expect(treeNode(page, ARUN.fullName)).toBeVisible();
    await expect(treeNode(page, RAVI.fullName)).toBeVisible();
    await expect(treeNode(page, ARUN.fullName).getByRole("button", { name: "Collapse" })).toHaveText("−");
  });
});

test.describe("5.5 / 6.7.2 deleting", () => {
  test("AC-ft-146: deleting the own record asks for one again, at once", async ({ page }) => {
    resetPeople([RAVI, ARUN]);
    setOwnPersonId(ARUN.id);
    await signInAsAdmin(page);
    await page.goto(`/people/${ARUN.id}`);
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await page.getByRole("dialog").getByLabel("Who is your favourite hero?").fill("shaktiman");
    await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
    await expect(prompt(page)).toBeVisible();
    await expect(page.getByLabel("Search people")).toBeVisible();
    expect(readOwnPersonId()).toBeNull();
  });

  test("AC-ft-175: deleting the person in view returns to the own record", async ({ page }) => {
    resetPeople([RAVI, ARUN]);
    setOwnPersonId(ARUN.id);
    await signInAsAdmin(page);
    await openTreeOn(page, RAVI.id);
    await page.goto(`/people/${RAVI.id}`);
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await page.getByRole("dialog").getByLabel("Who is your favourite hero?").fill("shaktiman");
    await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
    await expect(treeNode(page, ARUN.fullName)).toBeVisible();
    await expect(treeNode(page, RAVI.fullName)).toHaveCount(0);
  });
});
