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
