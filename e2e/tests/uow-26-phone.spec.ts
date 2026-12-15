// The phone layout (Vision Doc §7.3, 8.5; asked for by the owner, 2026-12-15): the focus tree,
// the bottom sheet, the canvas on a phone, the menu and "Add to home screen". Not ACs.
//
// Runs in the same Google Chrome as every other spec (owner, 2026-12-15: one browser), with a
// phone-sized touch screen. The family is theChinchwades (fixtures/families.ts).
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, resetPeople } from "../fixtures/db.ts";
import { SACHIN, theChinchwades } from "../fixtures/families.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { anyMiddle, named } from "../fixtures/test-data.ts";

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } as const;

test.beforeEach(async ({ page }) => {
  clearSignInFailures();
  resetPeople([SACHIN]);
  await signInAsAdmin(page);
});

// Full names carry a middle name (from the father or husband); tests name people without it.
const labelled = (prefix: string, name: string) => new RegExp(`^${prefix}${anyMiddle(name)}$`);
const has = (name: string) => new RegExp(anyMiddle(name));
const person = (page: Page, name: string) => page.getByRole("button", { name: labelled("Show the family of ", name) });
const details = (page: Page, name: string) => page.getByRole("button", { name: labelled("Details of ", name) });
const sheetOf = (page: Page, name: string) => page.getByRole("dialog", { name: named(name) });
const selected = (page: Page, name: string) => page.getByRole("region", { name: "Selected person" }).getByRole("heading", { name: named(name) });
const row = (page: Page, name: string) => page.getByTestId("focus-person").filter({ has: person(page, name) });
const everyone = /^Show the family of/;

test.describe("phone | 8.5 | focus tree", () => {
  test.use(PHONE);

  test("opens on one person with parents above, brothers and sisters beside, and no canvas", async ({ page }) => {
    await theChinchwades(page);
    await page.goto(`/tree/${SACHIN.id}`);

    await expect(page.getByTestId("focus-tree")).toBeVisible();
    await expect(selected(page, "Sachin Chinchwade")).toBeVisible();
    const parents = page.getByRole("region", { name: "Parents" });
    await expect(parents.getByRole("button", { name: everyone })).toHaveText([has("Ravi Chinchwade"), has("Kamal Chinchwade")]);
    const siblings = page.getByRole("region", { name: "Brothers and sisters" });
    await expect(siblings.getByRole("button", { name: everyone })).toHaveText([has("Asha Patil"), has("Neha Pawar")]); // oldest first (6.6.5)
    await expect(page.getByRole("region", { name: "Family tree" })).toHaveCount(0);
  });

  test("tapping someone walks to them; each marriage keeps its own children; Back walks back", async ({ page }) => {
    const { asha } = await theChinchwades(page);
    await page.goto(`/tree/${SACHIN.id}`);

    await person(page, "Asha Patil").click();

    await expect(page).toHaveURL(new RegExp(`/tree/${asha}$`));
    const marriage = page.getByRole("region", { name: labelled("Marriage to ", "Vijay Patil") });
    await expect(marriage.getByRole("button", { name: everyone })).toHaveText([has("Vijay Patil"), has("Rohan Patil"), has("Riya Patil")]);
    // Rohan's own wife is named under him, so a married child reads as a couple.
    await expect(marriage.getByTestId("focus-person").filter({ hasText: has("Rohan Patil") })).toContainText(has("Pooja Shinde"));

    await page.goBack();
    await expect(selected(page, "Sachin Chinchwade")).toBeVisible();
  });

  test("the three views: Relationship names everyone from the selected person's side", async ({ page }) => {
    await theChinchwades(page);
    await page.goto(`/tree/${SACHIN.id}`);

    await page.getByRole("radio", { name: "Relationship" }).click();

    await expect(page).toHaveURL(/\?view=relationship$/);
    await expect(row(page, "Ravi Chinchwade").getByTestId("node-tag")).toHaveText("Father");
    await expect(row(page, "Asha Patil").getByTestId("node-tag")).toHaveText("Sister");

    await page.getByRole("radio", { name: "Extended Family" }).click();
    await expect(page).toHaveURL(/\?view=extended$/);
    await expect(person(page, "Asha Patil")).toBeVisible();
  });
});

test.describe("phone | 8.5 | person sheet", () => {
  test.use(PHONE);

  test("Details opens a bottom sheet over the tree, with Full details and Edit", async ({ page }) => {
    const { asha } = await theChinchwades(page);
    await page.goto(`/tree/${SACHIN.id}`);

    await details(page, "Asha Patil").click();

    const sheet = sheetOf(page, "Asha Patil");
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText("Birth date");
    await expect(sheet).toContainText("1983");
    await sheet.getByRole("button", { name: "Close" }).click();
    await expect(sheet).toHaveCount(0);

    await details(page, "Asha Patil").click();
    await sheetOf(page, "Asha Patil").getByRole("button", { name: "Full details" }).click();
    await expect(page).toHaveURL(new RegExp(`/people/${asha}$`));

    await page.goBack();
    await details(page, "Asha Patil").click();
    await sheetOf(page, "Asha Patil").getByRole("button", { name: "Edit" }).click();
    await expect(page).toHaveURL(new RegExp(`/people/${asha}/edit$`));
  });

  test("Show their family, from the sheet, walks to that person", async ({ page }) => {
    const { asha } = await theChinchwades(page);
    await page.goto(`/tree/${SACHIN.id}`);

    await details(page, "Asha Patil").click();
    await sheetOf(page, "Asha Patil").getByRole("button", { name: "Show their family" }).click();

    await expect(page).toHaveURL(new RegExp(`/tree/${asha}$`));
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});

test.describe("phone | 8.5 | canvas, menu and search", () => {
  test.use(PHONE);

  test("the Tree layout shows the canvas with Expand all, and is remembered", async ({ page }) => {
    await theChinchwades(page);
    await page.goto(`/tree/${SACHIN.id}`);

    await page.getByRole("radio", { name: "Tree" }).click();

    await expect(page.getByRole("region", { name: "Family tree" })).toBeVisible();
    await page.getByRole("button", { name: "Expand all" }).click();
    await expect(page.getByTestId("family-name")).toHaveText("Chinchwade family");
    await expect(page.getByRole("button", { name: "Collapse all" })).toBeEnabled();

    await page.reload();
    await expect(page.getByRole("radio", { name: "Tree" })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByRole("region", { name: "Family tree" })).toBeVisible();
  });

  test("the menu holds Language, Find relation and Sign out", async ({ page }) => {
    await page.goto(`/tree/${SACHIN.id}`);

    await page.getByRole("button", { name: "Menu" }).click();

    const menu = page.getByRole("dialog", { name: "Menu" });
    await expect(menu.getByLabel("Language")).toBeVisible();
    await expect(menu.getByRole("button", { name: "Find relation" })).toBeVisible();
    await menu.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByLabel("Username")).toBeVisible();
  });

  test("search finds a person and walks to them", async ({ page }) => {
    const { vijay } = await theChinchwades(page);
    await page.goto(`/tree/${SACHIN.id}`);

    await page.getByRole("searchbox", { name: "Search people" }).fill("vijay");
    await page.getByRole("list", { name: "Search results" }).getByTestId("result-name").filter({ hasText: named("Vijay Patil") }).click();

    await expect(page).toHaveURL(new RegExp(`/tree/${vijay}$`));
    await expect(selected(page, "Vijay Patil")).toBeVisible();
  });
});

test.describe("phone | 8.5 | add to home screen", () => {
  test("the page links a manifest with the icons a phone needs", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
    const manifest = await (await page.request.get("/manifest.webmanifest")).json();
    expect(manifest).toMatchObject({ name: "Family Tree", display: "standalone", start_url: "/" });
    for (const icon of ["/icon-192.png", "/icon-512.png", "/apple-touch-icon.png", "/sw.js"]) {
      expect((await page.request.get(icon)).status(), icon).toBe(200);
    }
  });
});

test.describe("desktop | unchanged", () => {
  test("a desktop-sized window keeps the canvas and has no phone controls", async ({ page }) => {
    await theChinchwades(page);
    await page.goto(`/tree/${SACHIN.id}`);

    await expect(page.getByRole("region", { name: "Family tree" })).toBeVisible();
    await expect(page.getByRole("radiogroup", { name: "Tree layout" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Menu" })).toHaveCount(0);
    await page.getByRole("button", { name: "View details" }).first().click();
    await expect(page).toHaveURL(/\/people\//);
  });
});
