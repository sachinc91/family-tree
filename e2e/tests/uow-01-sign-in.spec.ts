// UOW-01 — Walking skeleton: sign-in to an empty app
// Written test-first (2026-12-13) from Vision Doc v0.18 §14, before any implementation.
// Depth: exactly the ACs (owner, 2026-12-13). A Then with two independent outcomes
// is split into two tests (a / b), because either half can fail on its own.
//
// Seeded by fixtures/global-setup.ts: admin "admin" / "family-tree-77" and one
// person, "Ravi Mehta". Every test starts in a fresh browser context: not signed in.
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures } from "../fixtures/db.ts";
import { ADMIN, SEEDED_PERSON, TEXT, TREE_SCREEN_TESTID } from "../fixtures/test-data.ts";

// Added by UOW-03's test-first pass: forget wrong attempts so the lockout (9.2.6)
// can't carry from one test to the next. Setup only; no assertion changed.
test.beforeEach(() => {
  clearSignInFailures();
});

async function signIn(page: Page, username: string, password: string) {
  await page.goto("/");
  await page.getByLabel(TEXT.usernameLabel).fill(username);
  await page.getByLabel(TEXT.passwordLabel).fill(password);
  // Wait for the sign-in request (§11: POST /api/session) to be answered, so the
  // "a" tests don't depend on the message the "b" tests check.
  const answered = page.waitForResponse(
    (r) => r.url().endsWith("/api/session") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: TEXT.signInButton }).click();
  await answered;
}

/** "They aren't signed in": the browser holds no session the API accepts (§11, 401). */
async function expectNotSignedIn(page: Page) {
  const me = await page.request.get("/api/me");
  expect(me.status()).toBe(401);
  await expect(page.getByTestId(TREE_SCREEN_TESTID)).toHaveCount(0);
}

test.describe("AC-ft-109 | 9.1 | SC-16 | security — opening the tree page while nobody is signed in", () => {
  // Given nobody is signed in. When a visitor opens the site's tree page address directly.
  test("AC-ft-109a: the sign-in screen is shown", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByLabel(TEXT.usernameLabel)).toBeVisible();
    await expect(page.getByLabel(TEXT.passwordLabel)).toBeVisible();
    await expect(page.getByRole("button", { name: TEXT.signInButton })).toBeVisible();
  });

  test("AC-ft-109b: no person's name, photo or details appear", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: TEXT.signInButton })).toBeVisible();
    await expect(page.getByText(SEEDED_PERSON.fullName)).toHaveCount(0);
    await expect(page.locator('img[src*="/api/photos/"]')).toHaveCount(0);
    await expect(page.getByTestId(TREE_SCREEN_TESTID)).toHaveCount(0);
  });
});

test.describe("AC-ft-112 | 9.2.1 | SC-27 | happy — correct username and password", () => {
  // Given the admin's username and password are set in the database (global setup).
  test("AC-ft-112: they are signed in and the tree opens", async ({ page }) => {
    await signIn(page, ADMIN.username, ADMIN.password);
    await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();
    await expect(page.getByRole("button", { name: TEXT.signInButton })).toHaveCount(0);
  });
});

test.describe("AC-ft-113 | 9.2.1 | SC-27 | negative — wrong username, correct password", () => {
  test("AC-ft-113a: they aren't signed in", async ({ page }) => {
    await signIn(page, "someone-else", ADMIN.password);
    await expectNotSignedIn(page);
  });

  test('AC-ft-113b: "Username or password is incorrect." is shown', async ({ page }) => {
    await signIn(page, "someone-else", ADMIN.password);
    await expect(page.getByText(TEXT.wrongCredentials, { exact: true })).toBeVisible();
  });
});

test.describe("AC-ft-114 | 9.2.1 | SC-27 | negative — correct username, wrong password", () => {
  test("AC-ft-114a: they aren't signed in", async ({ page }) => {
    await signIn(page, ADMIN.username, "family-tree-78");
    await expectNotSignedIn(page);
  });

  test('AC-ft-114b: "Username or password is incorrect." is shown', async ({ page }) => {
    await signIn(page, ADMIN.username, "family-tree-78");
    await expect(page.getByText(TEXT.wrongCredentials, { exact: true })).toBeVisible();
  });
});

test.describe("AC-ft-193 | 9.2.1 | SC-27 | edge — username case and spaces", () => {
  // Given the admin's username is set as "admin".
  test('AC-ft-193: signing in as "  ADMIN " with the correct password succeeds', async ({ page }) => {
    await signIn(page, "  ADMIN ", ADMIN.password);
    await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();
  });
});

test.describe("AC-ft-194 | 9.2.1 | SC-27 | negative — password case matters", () => {
  // Given the admin's password is set as "family-tree-77".
  test('AC-ft-194a: "FAMILY-TREE-77" doesn\'t sign them in', async ({ page }) => {
    await signIn(page, ADMIN.username, "FAMILY-TREE-77");
    await expectNotSignedIn(page);
  });

  test('AC-ft-194b: "Username or password is incorrect." is shown', async ({ page }) => {
    await signIn(page, ADMIN.username, "FAMILY-TREE-77");
    await expect(page.getByText(TEXT.wrongCredentials, { exact: true })).toBeVisible();
  });
});
