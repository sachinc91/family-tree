// UOW-02 — Password hash and the hash command
// Written test-first (2026-12-13) from Vision Doc v0.18 §14, before any implementation.
// Depth: exactly the ACs. A Then with two independent outcomes is split (a / b).
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, readAdminRow, setAdminPasswordHash } from "../fixtures/db.ts";
import { hashPassword } from "../../packages/shared/src/password.ts";
import { hashWithCommand } from "../fixtures/hash-command.ts";
import { ADMIN, TEXT, TREE_SCREEN_TESTID } from "../fixtures/test-data.ts";

// Added by UOW-03's test-first pass: forget wrong attempts so the lockout (9.2.6)
// can't carry from one test to the next. Setup only; no assertion changed.
test.beforeEach(() => {
  clearSignInFailures();
});

async function signIn(page: Page, username: string, password: string) {
  await page.goto("/");
  await page.getByLabel(TEXT.usernameLabel).fill(username);
  await page.getByLabel(TEXT.passwordLabel).fill(password);
  const answered = page.waitForResponse(
    (r) => r.url().endsWith("/api/session") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: TEXT.signInButton }).click();
  await answered;
}

// Every other spec expects the seeded password, so put it back after each test here.
test.afterEach(async () => {
  setAdminPasswordHash(await hashPassword(ADMIN.password));
});

test.describe("AC-ft-115 | 9.2.2, 9.2.7 | SC-27 | end-to-end — changing the password in the database", () => {
  test('AC-ft-115: after the owner puts a hash of "new-pass-2" in the database, "new-pass-2" signs in', async ({ page, browser }) => {
    // Given the admin can sign in with password "old-pass-1".
    setAdminPasswordHash(hashWithCommand("old-pass-1"));
    await signIn(page, ADMIN.username, "old-pass-1");
    await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();

    // When the owner makes a hash of "new-pass-2" with the hash command, puts it in the
    // database in place of the old hash, and the admin then signs in with "new-pass-2".
    setAdminPasswordHash(hashWithCommand("new-pass-2"));
    const fresh = await browser.newPage();
    await signIn(fresh, ADMIN.username, "new-pass-2");

    // Then the sign-in succeeds.
    await expect(fresh.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();
    await fresh.close();
  });
});

test.describe("AC-ft-116 | 9.2.3 | SC-27 | negative — no account, change-password or recovery screens", () => {
  const FORBIDDEN = /forgot|recover|reset|change (your )?password|new password|create (an )?account|sign up|register/i;

  test("AC-ft-116a: the sign-in screen offers nothing but Username, Password and Sign in", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: TEXT.signInButton })).toBeVisible();
    await expect(page.getByRole("link")).toHaveCount(0);
    await expect(page.getByRole("button")).toHaveCount(1);
    await expect(page.getByRole("textbox")).toHaveCount(2); // username and password
    await expect(page.getByText(FORBIDDEN)).toHaveCount(0);
  });

  test("AC-ft-116b: once signed in, no screen or action offers any of these", async ({ page }) => {
    await signIn(page, ADMIN.username, ADMIN.password);
    await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();
    await expect(page.getByRole("link", { name: FORBIDDEN })).toHaveCount(0);
    await expect(page.getByRole("button", { name: FORBIDDEN })).toHaveCount(0);
    await expect(page.getByText(FORBIDDEN)).toHaveCount(0);
  });
});

test.describe("AC-ft-172 | 9.2.4 | SC-27 | security — the database never holds the password", () => {
  test('AC-ft-172: the stored value doesn\'t contain "family-tree-77" anywhere', async () => {
    // Given the owner has set the admin password "family-tree-77" using the hash command.
    setAdminPasswordHash(hashWithCommand(ADMIN.password));
    // When a tester reads the admin row in the database.
    const row = readAdminRow();
    // Then the stored value doesn't contain the password anywhere.
    expect(JSON.stringify(row)).not.toContain(ADMIN.password);
  });
});

test.describe("AC-ft-173 | 9.2.4 | SC-27 | security — the stored hash can't be used as a password", () => {
  test("AC-ft-173a: entering the copied hash as the password doesn't sign them in", async ({ page }) => {
    setAdminPasswordHash(hashWithCommand(ADMIN.password));
    const copiedHash = readAdminRow().password_hash;
    await signIn(page, ADMIN.username, copiedHash);
    const me = await page.request.get("/api/me");
    expect(me.status()).toBe(401);
    await expect(page.getByTestId(TREE_SCREEN_TESTID)).toHaveCount(0);
  });

  test('AC-ft-173b: "Username or password is incorrect." is shown', async ({ page }) => {
    setAdminPasswordHash(hashWithCommand(ADMIN.password));
    const copiedHash = readAdminRow().password_hash;
    await signIn(page, ADMIN.username, copiedHash);
    await expect(page.getByText(TEXT.wrongCredentials, { exact: true })).toBeVisible();
  });
});

test.describe("AC-ft-174 | 9.2.7 | SC-27 | edge — hashing the same password twice", () => {
  test("AC-ft-174a: the two hashes are different", async () => {
    expect(hashWithCommand(ADMIN.password)).not.toBe(hashWithCommand(ADMIN.password));
  });

  test('AC-ft-174b: "family-tree-77" signs in with each of them', async ({ browser }) => {
    for (const hash of [hashWithCommand(ADMIN.password), hashWithCommand(ADMIN.password)]) {
      setAdminPasswordHash(hash);
      const page = await browser.newPage();
      await signIn(page, ADMIN.username, ADMIN.password);
      await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();
      await page.close();
    }
  });
});
