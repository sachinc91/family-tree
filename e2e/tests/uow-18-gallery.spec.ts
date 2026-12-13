// UOW-18 — Gallery, profile photo and avatar
// Written test-first (2026-12-13) from Vision Doc v0.18 §14. Depth: exactly the ACs (owner).
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, readPhotos, readProfilePhotoId, resetPeople } from "../fixtures/db.ts";
import { createThroughApi, openEdit } from "../fixtures/person-form.ts";
import { pickPhotos, shownPhotos } from "../fixtures/photos.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { openTreeOn, treeNode } from "../fixtures/tree.ts";
import { ARUN, SEEDED_PERSON as RAVI } from "../fixtures/test-data.ts";

const CONFIRM = "Delete this photo? This can't be undone."; // 1.7.7

test.beforeEach(async ({ page }) => {
  clearSignInFailures();
  resetPeople([RAVI, ARUN]);
  await signInAsAdmin(page);
});

/** Arun's record, open for editing, with the photos the test needs. */
async function arunWithPhotos(page: Page, howMany: number) {
  await openEdit(page, ARUN.id, ARUN.fullName, { signedIn: true });
  const names = Array.from({ length: howMany }, (_, i) => ({ name: `photo-${i + 1}.jpg`, type: "image/jpeg" }));
  const codes = await pickPhotos(page, names);
  expect(codes.every((c) => c === 201)).toBe(true);
  await expect(shownPhotos(page)).toHaveCount(howMany);
  return readPhotos(ARUN.id).map((p) => p.id);
}

/** The picture on a person's node: their profile photo, or the gender avatar (1.7.2, 1.7.3). */
function nodePicture(page: Page, fullName: string) {
  return {
    photo: treeNode(page, fullName).getByTestId("profile-photo"),
    avatar: treeNode(page, fullName).getByTestId("avatar"),
  };
}

test.describe("1.7.2 the profile photo", () => {
  test("AC-ft-19: marking the second photo shows it on the node", async ({ page }) => {
    const ids = await arunWithPhotos(page, 2);
    await page.getByRole("button", { name: "Make photo 2 the profile photo" }).click();
    await expect(page.getByTestId("profile-mark")).toHaveCount(1);
    expect(readProfilePhotoId(ARUN.id)).toBe(ids[1]);
    await openTreeOn(page, ARUN.id);
    await expect(nodePicture(page, ARUN.fullName).photo).toHaveAttribute("data-photo-id", ids[1]!);
    await expect(nodePicture(page, ARUN.fullName).avatar).toHaveCount(0);
  });
});

test.describe("1.7.3 the default avatar", () => {
  test("AC-ft-20: a Male person with no photos shows the Male avatar", async ({ page }) => {
    await openTreeOn(page, ARUN.id);
    const picture = nodePicture(page, ARUN.fullName);
    await expect(picture.avatar).toHaveAttribute("data-gender", "MALE");
    await expect(picture.photo).toHaveCount(0);
  });

  test("AC-ft-21: a Female person shows the Female avatar, different from the Male one", async ({ page }) => {
    const meera = await createThroughApi(page, { fullName: "Meera Mehta", gender: "FEMALE" });
    await openTreeOn(page, meera);
    const hers = treeNode(page, "Meera Mehta").getByTestId("avatar");
    await expect(hers).toHaveAttribute("data-gender", "FEMALE");
    await expect(hers).toHaveAccessibleName("Female avatar");
    const femaleDrawing = await hers.evaluate((el) => el.innerHTML);
    await openTreeOn(page, ARUN.id);
    const his = treeNode(page, ARUN.fullName).getByTestId("avatar");
    await expect(his).toHaveAccessibleName("Male avatar");
    // The two avatars are drawn differently, not just labeled differently.
    expect(femaleDrawing).not.toBe(await his.evaluate((el) => el.innerHTML));
  });

  test("AC-ft-22: two photos and none marked still shows the Male avatar", async ({ page }) => {
    await arunWithPhotos(page, 2);
    expect(readProfilePhotoId(ARUN.id)).toBeNull(); // uploading never marks one (1.7.3)
    await openTreeOn(page, ARUN.id);
    const picture = nodePicture(page, ARUN.fullName);
    await expect(picture.avatar).toHaveAttribute("data-gender", "MALE");
    await expect(picture.photo).toHaveCount(0);
  });

  test("AC-ft-134: deleting the profile photo returns the node to the Male avatar", async ({ page }) => {
    const ids = await arunWithPhotos(page, 1);
    await page.getByRole("button", { name: "Make photo 1 the profile photo" }).click();
    await expect(page.getByTestId("profile-mark")).toHaveCount(1);
    await page.getByRole("button", { name: "Delete photo 1" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
    await expect(shownPhotos(page)).toHaveCount(0);
    expect(readPhotos(ARUN.id)).toHaveLength(0);
    expect(readProfilePhotoId(ARUN.id)).toBeNull();
    expect(ids).toHaveLength(1);
    await openTreeOn(page, ARUN.id);
    await expect(nodePicture(page, ARUN.fullName).avatar).toHaveAttribute("data-gender", "MALE");
  });
});

test.describe("1.7.7 deleting a photo asks first", () => {
  test("AC-ft-183: Delete shows the 1.7.7 message, and the photo is still there", async ({ page }) => {
    await arunWithPhotos(page, 1);
    await page.getByRole("button", { name: "Delete photo 1" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText(CONFIRM);
    await expect(dialog.getByRole("button", { name: "Delete", exact: true })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Cancel", exact: true })).toBeVisible();
    expect(readPhotos(ARUN.id)).toHaveLength(1);
    await expect(shownPhotos(page)).toHaveCount(1);
  });

  test("AC-ft-184: Cancel deletes nothing, and the photo is still on the record", async ({ page }) => {
    await arunWithPhotos(page, 1);
    await page.getByRole("button", { name: "Delete photo 1" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(readPhotos(ARUN.id)).toHaveLength(1);
    await page.goto(`/people/${ARUN.id}`);
    await expect(shownPhotos(page)).toHaveCount(1);
  });
});
