// "How are they related?" (Vision Doc 6.8; asked for by the owner, 2026-12-15). Not ACs.
// The family is in fixtures/families.ts. Sachin is the admin's own record. The relation words
// themselves are checked in packages/shared/test/kinship.test.ts.
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, resetPeople } from "../fixtures/db.ts";
import { SACHIN, theChinchwades } from "../fixtures/families.ts";
import { createThroughApi } from "../fixtures/person-form.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { openTreeOn } from "../fixtures/tree.ts";

test.beforeEach(async ({ page }) => {
  clearSignInFailures();
  resetPeople([SACHIN]);
  await signInAsAdmin(page);
});

const forward = (page: Page) => page.getByTestId("relation-forward");
const backward = (page: Page) => page.getByTestId("relation-backward");

test("from a person's record: Ravi is Sachin's father, and Sachin is Ravi's son", async ({ page }) => {
  const { ravi } = await theChinchwades(page);
  await page.goto(`/people/${ravi}`);

  await page.getByRole("button", { name: "How are we related?" }).click();

  await expect(page).toHaveURL(new RegExp(`/relation\\?a=${SACHIN.id}&b=${ravi}$`));
  await expect(forward(page).getByTestId("relation-word")).toHaveText("Father");
  await expect(forward(page).getByTestId("relation-sentence")).toHaveText("Ravi is Sachin's father.");
  await expect(backward(page).getByTestId("relation-word")).toHaveText("Son");
  await expect(backward(page).getByTestId("relation-sentence")).toHaveText("Sachin is Ravi's son.");
});

test("in Marathi, a common second word is shown too: वडील (किंवा बाबा)", async ({ page }) => {
  const { ravi } = await theChinchwades(page);
  await page.goto(`/relation?a=${SACHIN.id}&b=${ravi}`);
  await page.getByRole("combobox", { name: "Language" }).first().selectOption("mr");
  await expect(forward(page).getByTestId("relation-word")).toHaveText("वडील");
  await expect(forward(page).getByTestId("relation-alt")).toHaveText("(किंवा बाबा)");
});

test("the own record has no 'How are we related?' button", async ({ page }) => {
  await page.goto(`/people/${SACHIN.id}`);
  await expect(page.getByRole("button", { name: "Edit" })).toBeVisible();
  await expect(page.getByRole("button", { name: "How are we related?" })).toHaveCount(0);
});

test("a nephew, with the chain that joins them, in English and in Marathi", async ({ page }) => {
  const { rohan } = await theChinchwades(page);
  await page.goto(`/relation?a=${SACHIN.id}&b=${rohan}`);

  await expect(forward(page).getByTestId("relation-word")).toHaveText("Nephew (sister's son)");
  // Sachin (1980) is older than Rohan's mother Asha (1983).
  await expect(backward(page).getByTestId("relation-word")).toHaveText("Uncle (mother's elder brother)");
  await expect(page.getByTestId("chain-step")).toHaveText(["→ Younger sister →", "→ Son →"]);

  await page.getByRole("combobox", { name: "Language" }).first().selectOption("mr");

  await expect(forward(page).getByTestId("relation-word")).toHaveText("भाचा");
  await expect(forward(page).getByTestId("relation-sentence")).toHaveText(/चा भाचा आहे\.$/);
  await expect(backward(page).getByTestId("relation-word")).toHaveText("मोठे मामा");
  await expect(backward(page).getByTestId("relation-sentence")).toHaveText(/चे मोठे मामा आहेत\.$/);
});

test("a relation with no word of its own is spelled out; Swap turns it round", async ({ page }) => {
  const { pooja } = await theChinchwades(page);
  await page.goto(`/relation?a=${SACHIN.id}&b=${pooja}`);
  await expect(forward(page).getByTestId("relation-sentence")).toHaveText("Pooja is Sachin's sister's son's wife.");

  await page.getByRole("button", { name: "Swap the two people" }).click();

  await expect(page).toHaveURL(new RegExp(`/relation\\?a=${pooja}&b=${SACHIN.id}$`));
  await expect(forward(page).getByTestId("relation-sentence")).toHaveText("Sachin is Pooja's husband's mother's brother.");
});

test("from the tree, pick the second person by search; someone unlinked has no relation", async ({ page }) => {
  await theChinchwades(page);
  const stranger = await createThroughApi(page, { fullName: "Nobody Linked", gender: "MALE" });
  await openTreeOn(page, SACHIN.id);

  await page.getByRole("button", { name: "Find relation" }).click();
  await page.getByRole("searchbox", { name: "Search for the second person" }).fill("Mohan Patil");
  await page.getByTestId("result-name").filter({ hasText: /^Mohan Patil$/ }).click();

  await expect(forward(page).getByTestId("relation-sentence")).toHaveText("Mohan is Sachin's sister's husband's father.");

  await page.goto(`/relation?a=${SACHIN.id}&b=${stranger}`);
  await expect(page.getByTestId("no-relation")).toBeVisible();
});
