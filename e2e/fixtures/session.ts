// Signing in through the sign-in screen, shared by the specs from UOW-04 on.
import { expect, type Page } from "@playwright/test";
import { ADMIN, TEXT, TREE_SCREEN_TESTID } from "./test-data.ts";

export async function signIn(page: Page, username: string, password: string): Promise<void> {
  await page.goto("/");
  await page.getByLabel(TEXT.usernameLabel).fill(username);
  await page.getByLabel(TEXT.passwordLabel).fill(password);
  const answered = page.waitForResponse(
    (r) => r.url().endsWith("/api/session") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: TEXT.signInButton }).click();
  await answered;
}

/**
 * Sign in as the admin and wait for the tree screen. Used by every test that isn't about
 * the sign-in screen itself: it signs in with the same request the screen sends, from the
 * page, so the browser keeps the cookie exactly as after a real sign-in, without typing
 * into the form each time. (The sign-in tests use signIn() above, through the screen.)
 */
export async function signInAsAdmin(page: Page): Promise<void> {
  await signInAsAdminWithoutScreen(page);
  await page.goto("/");
  await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();
}

/** The same quick sign-in, without waiting for any screen (UOW-16: the own-record prompt shows first). */
export async function signInAsAdminWithoutScreen(page: Page): Promise<void> {
  await page.goto("/");
  const status = await page.evaluate(async ({ username, password }) => {
    const response = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    return response.status;
  }, ADMIN);
  expect(status).toBe(204);
}
