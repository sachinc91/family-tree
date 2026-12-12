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

/** Sign in as the admin and wait for the tree screen. */
export async function signInAsAdmin(page: Page): Promise<void> {
  await signIn(page, ADMIN.username, ADMIN.password);
  await expect(page.getByTestId(TREE_SCREEN_TESTID)).toBeVisible();
}
