// UOW-03 — Sessions, sign-out, lockout, cross-site protection
// Written test-first (2026-12-13) from Vision Doc v0.18 §14, before any implementation.
// Depth: exactly the ACs (owner, 2026-12-13). A Then with two independent outcomes
// is split into two tests (a / b), because either half can fail on its own.
//
// Where an AC's Given is a state the site must be in ("sign-in was locked"), the test
// checks that state before the When. Otherwise a site with no lock at all would pass
// AC-ft-168 and AC-ft-191 without doing anything.
//
// Time: the e2e server can't be moved forward, so "29 days ago" and "16 minutes later"
// are made by moving the stored times back (fixtures/db.ts).
import { devices, expect, test, type Page } from "@playwright/test";
import { hashPassword } from "../../packages/shared/src/password.ts";
import { ageSessions, ageSignInFailures, clearSignInFailures, setAdminPasswordHash } from "../fixtures/db.ts";
import { ADMIN, SEEDED_PERSON, TEXT, TREE_SCREEN_TESTID } from "../fixtures/test-data.ts";

const WRONG_PASSWORD = "family-tree-78";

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

async function wrongAttempts(page: Page, count: number) {
  for (let i = 0; i < count; i++) await signIn(page, ADMIN.username, WRONG_PASSWORD);
}

/** "They aren't signed in": the browser holds no session the API accepts (§11, 401). */
async function expectNotSignedIn(page: Page) {
  const me = await page.request.get("/api/me");
  expect(me.status()).toBe(401);
  await expect(page.getByTestId(TREE_SCREEN_TESTID)).toHaveCount(0);
}

async function expectSignInScreen(page: Page) {
  await expect(page.getByRole("button", { name: TEXT.signInButton })).toBeVisible();
  await expect(page.getByTestId(TREE_SCREEN_TESTID)).toHaveCount(0);
}

const alert = (page: Page) => page.getByRole("alert");

test.beforeEach(() => {
  clearSignInFailures();
});

test.describe("AC-ft-164 | 9.2.5 | SC-38 | happy — signing out", () => {
  test('AC-ft-164: after "Sign out", opening the tree page again shows the sign-in screen and no person\'s details', async ({ page }) => {
    // Given the admin is signed in and viewing the tree.
    await signIn(page, ADMIN.username, ADMIN.password);
    await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();

    // When they choose "Sign out", then open the tree page address again.
    await page.getByRole("button", { name: TEXT.signOutButton }).click();
    await page.goto("/");

    // Then the sign-in screen is shown, and no person's details appear.
    await expectSignInScreen(page);
    await expect(page.getByText(SEEDED_PERSON.fullName)).toHaveCount(0);
    await expectNotSignedIn(page);
  });
});

test.describe("AC-ft-165 / 166 | 9.2.5 | SC-38 — staying signed in for 30 days", () => {
  test("AC-ft-165: signed in 29 days ago and not signed out, the tree opens without asking to sign in", async ({ page }) => {
    await signIn(page, ADMIN.username, ADMIN.password);
    await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();
    ageSessions(29);

    await page.goto("/");

    await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();
  });

  test("AC-ft-166: signed in 31 days ago and not signed out, the sign-in screen is shown", async ({ page }) => {
    await signIn(page, ADMIN.username, ADMIN.password);
    await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();
    ageSessions(31);

    await page.goto("/");

    await expectSignInScreen(page);
  });
});

test.describe("AC-ft-167 | 9.2.6 | SC-38 | negative — 5 wrong passwords in the last 10 minutes", () => {
  // Given someone has entered a wrong password 5 times in the last 10 minutes.
  // When they enter the correct username and password.
  test("AC-ft-167a: they aren't signed in", async ({ page }) => {
    await wrongAttempts(page, 5);
    await signIn(page, ADMIN.username, ADMIN.password);
    await expectNotSignedIn(page);
  });

  test('AC-ft-167b: "Too many attempts. Try again in 15 minutes." is shown', async ({ page }) => {
    await wrongAttempts(page, 5);
    await signIn(page, ADMIN.username, ADMIN.password);
    await expect(alert(page)).toHaveText(TEXT.tooManyAttempts);
  });
});

test.describe("AC-ft-168 | 9.2.6 | SC-38 | happy — the lock ends after 15 minutes", () => {
  test("AC-ft-168: 16 minutes after the lock started, the correct password signs them in", async ({ page }) => {
    // Given sign-in was locked by 5 wrong attempts (checked: a correct attempt is refused) ...
    await wrongAttempts(page, 5);
    await signIn(page, ADMIN.username, ADMIN.password);
    await expect(alert(page)).toHaveText(TEXT.tooManyAttempts);
    // ... and 16 minutes have passed since the lock started.
    ageSignInFailures(16);

    // When the admin enters the correct username and password.
    await signIn(page, ADMIN.username, ADMIN.password);

    // Then they are signed in.
    await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();
  });
});

test.describe("AC-ft-190 | 9.2.6.1 | SC-38 | edge — a correct sign-in resets the count", () => {
  test('AC-ft-190: after 4 wrong, a correct sign-in, and sign-out, 4 more wrong each show "Username or password is incorrect."', async ({ page }) => {
    // Given someone has entered a wrong password 4 times in the last 5 minutes.
    await wrongAttempts(page, 4);

    // When they sign in correctly, sign out, and then enter a wrong password 4 more times.
    await signIn(page, ADMIN.username, ADMIN.password);
    await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();
    await page.getByRole("button", { name: TEXT.signOutButton }).click();
    await expectSignInScreen(page);

    // Then none of those 4 attempts shows the lock message; each shows the wrong-password one.
    for (let attempt = 1; attempt <= 4; attempt++) {
      await signIn(page, ADMIN.username, WRONG_PASSWORD);
      await expect(alert(page), `wrong attempt ${attempt} after the reset`).toHaveText(TEXT.wrongCredentials);
    }
  });
});

test.describe("AC-ft-191 | 9.2.6.2 | SC-38 | edge — attempts during a lock don't extend it", () => {
  test("AC-ft-191: a wrong password 10 minutes into the lock doesn't stop the correct one working at 16 minutes", async ({ page }) => {
    // Given sign-in was locked by 5 wrong attempts ...
    await wrongAttempts(page, 5);
    // ... and 10 minutes into the lock a wrong password was entered again (refused by the lock).
    ageSignInFailures(10);
    await signIn(page, ADMIN.username, WRONG_PASSWORD);
    await expect(alert(page)).toHaveText(TEXT.tooManyAttempts);

    // When, 16 minutes after the lock started, the admin enters the correct username and password.
    ageSignInFailures(6);
    await signIn(page, ADMIN.username, ADMIN.password);

    // Then they are signed in.
    await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();
  });
});

test.describe("AC-ft-192 | 9.2.8 | SC-38 | security — changing the password ends every session", () => {
  test.afterEach(async () => {
    setAdminPasswordHash(await hashPassword(ADMIN.password));
  });

  test("AC-ft-192: after the owner replaces the hash, both the phone and the desktop show the sign-in screen", async ({ browser }) => {
    // Given the admin is signed in on a phone and on a desktop.
    const { defaultBrowserType: _ignored, ...phone } = devices["Pixel 7"];
    const phoneContext = await browser.newContext(phone);
    const desktopContext = await browser.newContext();
    const onPhone = await phoneContext.newPage();
    const onDesktop = await desktopContext.newPage();
    for (const device of [onPhone, onDesktop]) {
      await signIn(device, ADMIN.username, ADMIN.password);
      await expect(device.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();
    }

    // When the owner replaces the password hash in the database, then the admin opens the tree on each device.
    setAdminPasswordHash(await hashPassword("replaced-pass-3"));
    await onPhone.goto("/");
    await onDesktop.goto("/");

    // Then both devices show the sign-in screen.
    await expectSignInScreen(onPhone);
    await expectSignInScreen(onDesktop);

    await phoneContext.close();
    await desktopContext.close();
  });
});

test.describe("AC-ft-195 | §7.1.1 | SC-16 | security — a change request from another website", () => {
  // Partial coverage: no endpoint that deletes a person exists yet, so this checks the
  // same rule on the one change this unit has, signing out (DELETE /api/session, §11).
  // The Kiran form of this AC needs re-running once deleting a person is built.
  test("AC-ft-195: a sign-out sent by another website is refused, and the admin stays signed in", async ({ page }) => {
    // Given the admin is signed in.
    await signIn(page, ADMIN.username, ADMIN.password);
    await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();

    // When a page on another website, using the same browser's cookie, sends a change request.
    const fromElsewhere = await page.request.delete("/api/session", {
      headers: { Origin: "https://another-site.example" },
    });

    // Then the request is refused, and nothing changed: the admin is still signed in.
    expect(fromElsewhere.ok(), `status ${fromElsewhere.status()}`).toBe(false);
    await page.goto("/");
    await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();

    // Control: the same request from the site's own page works, so the refusal above
    // came from the other-website check and not from a missing endpoint.
    const fromOwnPage = await page.evaluate(async () => (await fetch("/api/session", { method: "DELETE" })).status);
    expect(fromOwnPage).toBe(204);
    await page.goto("/");
    await expectSignInScreen(page);
  });
});

test.describe("AC-ft-196 | §7.1.1 | SC-16 | security — page scripts can't read the session cookie", () => {
  test("AC-ft-196: document.cookie doesn't list the session cookie", async ({ page, context }) => {
    // Given the admin is signed in (checked: the browser does hold a cookie for the site).
    await signIn(page, ADMIN.username, ADMIN.password);
    await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();
    const cookies = await context.cookies();
    expect(cookies.length).toBeGreaterThan(0);

    // When a tester runs document.cookie in the browser console.
    const visibleToScripts = await page.evaluate(() => document.cookie);

    // Then the session cookie isn't listed.
    for (const cookie of cookies) expect(visibleToScripts).not.toContain(`${cookie.name}=`);
  });
});
