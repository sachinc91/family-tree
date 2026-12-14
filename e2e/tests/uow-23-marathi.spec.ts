// Names shown in Marathi (Vision Doc 8.3, asked for by the owner, 2026-12-15). Not ACs.
// Every word used here is saved first, so no test depends on the outside spelling service.
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, resetPeople, runSql } from "../fixtures/db.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { openTreeOn, treeNode } from "../fixtures/tree.ts";
import { ARUN, SEEDED_PERSON as RAVI, SITA } from "../fixtures/test-data.ts";

const SPELLINGS: Record<string, string> = { arun: "अरुण", ravi: "रवी", mehta: "मेहता", sita: "सीता", gopal: "गोपाळ" };

test.beforeEach(async ({ page }) => {
  clearSignInFailures();
  resetPeople([RAVI, ARUN, SITA]);
  const words = `${RAVI.fullName} ${ARUN.fullName} ${SITA.fullName}`.toLowerCase().split(" ");
  for (const word of new Set(words)) {
    runSql(`INSERT INTO name_words (english, marathi) VALUES ('${word}', '${SPELLINGS[word] ?? "नाव"}');`);
  }
  await signInAsAdmin(page);
});

const spellings = async (page: Page) =>
  (await (await page.request.get("/api/name-words")).json()) as { word: string; marathi: string | null; checked: boolean }[];

/** A device where no language has been chosen yet. */
async function forgetLanguage(page: Page) {
  await page.evaluate(() => localStorage.removeItem("language"));
}

const inMarathi = (fullName: string) =>
  fullName
    .toLowerCase()
    .split(" ")
    .map((w) => SPELLINGS[w] ?? "नाव")
    .join(" ");

test("names show in Marathi until English is chosen, and the choice is kept", async ({ page }) => {
  await forgetLanguage(page);
  await openTreeOn(page, ARUN.id);
  await expect(page.getByLabel("Language")).toHaveValue("mr");
  await expect(treeNode(page, inMarathi(ARUN.fullName))).toBeVisible();

  await page.getByLabel("Language").selectOption("en");
  await expect(treeNode(page, ARUN.fullName)).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Language")).toHaveValue("en");
});

test("saving a person saves the Marathi typed in the form as checked", async ({ page }) => {
  runSql("INSERT INTO name_words (english, marathi) VALUES ('neel', 'नील');");
  await forgetLanguage(page);
  await page.goto("/people/new");
  await page.getByLabel("First name").first().fill("Neel");
  await page.getByLabel("Last name").first().fill("Mehta");
  await page.getByRole("radio", { name: "Male", exact: true }).check();
  await expect(page.getByLabel("Neel in Marathi")).toHaveValue("नील");
  await expect(page.getByLabel("Mehta in Marathi")).toHaveValue("मेहता");

  await page.getByLabel("Neel in Marathi").fill("निल");
  await page.getByRole("button", { name: "Save", exact: true }).click();

  await expect(treeNode(page, "निल मेहता")).toBeVisible();
  expect(await spellings(page)).toContainEqual({ word: "neel", marathi: "निल", checked: true });
});

test("Check spellings lists the unchecked words and confirms them together", async ({ page }) => {
  await forgetLanguage(page);
  await openTreeOn(page, ARUN.id);
  await page.getByRole("button", { name: "Check spellings" }).click();

  await page.getByLabel("Mehta in Marathi").fill("महेता");
  await page.getByRole("button", { name: "Save all as checked" }).click();

  await expect(page.getByText("Every spelling has been checked.")).toBeVisible();
  const saved = await spellings(page);
  expect(saved.every((w) => w.checked)).toBe(true);
  expect(saved).toContainEqual({ word: "mehta", marathi: "महेता", checked: true });
});

test("a corrected word is saved and used wherever that word appears", async ({ page }) => {
  await forgetLanguage(page);
  await page.goto(`/people/${ARUN.id}`);
  const word = ARUN.fullName.split(" ").at(-1)!;

  await page.getByRole("button", { name: `Change ${word}` }).click();
  await page.getByLabel(`${word} in Marathi`).fill("not marathi");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Type the name in Marathi.")).toBeVisible();

  await page.getByLabel(`${word} in Marathi`).fill("महेता");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("महेता");

  // Ravi shares the word, so his name has the new spelling too.
  await openTreeOn(page, RAVI.id);
  await expect(treeNode(page, inMarathi(RAVI.fullName).replace("मेहता", "महेता"))).toBeVisible();
});
