// UOW-17 — Photo upload pipeline and private photo serving
// Written test-first (2026-12-13) from Vision Doc v0.18 §14. Depth: exactly the ACs (owner).
//
// Partial coverage, finished by a later unit:
// - AC-ft-133 (a HEIC photo taken on an iPhone) needs a real HEIC file; see the note on that test.
// - The gallery actions in AC-ft-134 and 183–184 belong to UOW-18.
import { expect, test, type Page } from "@playwright/test";
import { join } from "node:path";
import { clearSignInFailures, fillPhotoStorage, readPhotos, resetPeople, seedPhotos } from "../fixtures/db.ts";
import { openAddPerson, openEdit, save, saveNew, stored } from "../fixtures/person-form.ts";
import { pickPhotos, shownPhotos, shownSize } from "../fixtures/photos.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { ARUN, FORM, SEEDED_PERSON as RAVI } from "../fixtures/test-data.ts";

const TEN_MB = 10 * 1024 * 1024;
/** A photo straight off an iPhone, given by the owner for AC-ft-133 (2026-12-13). */
const IPHONE_PHOTO = join(import.meta.dirname, "..", "fixtures", "photos", "shelf-christmas-decoration.heic");
const MESSAGE = {
  tooLarge: (name: string) => `${name} is larger than 10 MB.`, // 1.7.4
  wrongFormat: (name: string) => `${name} isn't a JPG, PNG or HEIC image.`, // 1.7.4
  tooMany: "A person can have up to 20 photos.", // 1.7.4
  storageFull: "Photo storage is full. Delete some photos to add more.", // 1.7.6
};

test.beforeEach(async ({ page }) => {
  clearSignInFailures();
  resetPeople([RAVI, ARUN]);
  await signInAsAdmin(page);
});

/** "Arun's record is open for editing." */
async function editArun(page: Page) {
  await openEdit(page, ARUN.id, ARUN.fullName, { signedIn: true });
  await expect(page.getByLabel("Add photos")).toBeVisible();
}

test.describe("1.7 uploading", () => {
  test("AC-ft-18: three JPGs are saved at once, without pressing Save, and shown on the record", async ({ page }) => {
    await editArun(page);
    const codes = await pickPhotos(page, [
      { name: "one.jpg", type: "image/jpeg" },
      { name: "two.jpg", type: "image/jpeg" },
      { name: "three.jpg", type: "image/jpeg" },
    ]);
    expect(codes).toEqual([201, 201, 201]);
    await expect(shownPhotos(page)).toHaveCount(3);
    expect(readPhotos(ARUN.id)).toHaveLength(3); // saved without pressing Save
    await page.goto(`/people/${ARUN.id}`);
    await expect(shownPhotos(page)).toHaveCount(3);
  });

  test("AC-ft-131: a file of exactly 10 MB is saved and shown", async ({ page }) => {
    await editArun(page);
    const codes = await pickPhotos(page, [{ name: "wedding.jpg", type: "image/jpeg", padToBytes: TEN_MB }]);
    expect(codes).toEqual([201]);
    await expect(shownPhotos(page)).toHaveCount(1);
    expect(readPhotos(ARUN.id)).toHaveLength(1);
  });

  test("AC-ft-181: a photo uploaded before Cancel stays on the record", async ({ page }) => {
    await editArun(page);
    await pickPhotos(page, [{ name: "one.jpg", type: "image/jpeg" }]);
    await page.getByRole("button", { name: "Cancel" }).click();
    expect(readPhotos(ARUN.id)).toHaveLength(1);
    await page.goto(`/people/${ARUN.id}`);
    await expect(shownPhotos(page)).toHaveCount(1);
  });

  test("AC-ft-180: no photo upload before the first Save; Edit offers it afterwards", async ({ page }) => {
    await openAddPerson(page, { signedIn: true });
    await expect(page.getByLabel("Add photos")).toHaveCount(0);
    await page.getByLabel(FORM.fullName).fill("Asha Rao");
    await page.getByRole("radio", { name: FORM.female, exact: true }).check();
    const id = await saveNew(page);
    await openEdit(page, id, "Asha Rao", { signedIn: true });
    await expect(page.getByLabel("Add photos")).toBeVisible();
  });
});

test.describe("1.7.4 limits", () => {
  test("AC-ft-130: an 11 MB file isn't attached, and says so", async ({ page }) => {
    await editArun(page);
    await pickPhotos(page, [{ name: "wedding.jpg", type: "image/jpeg", padToBytes: 11 * 1024 * 1024 }]);
    await expect(page.getByText(MESSAGE.tooLarge("wedding.jpg"))).toBeVisible();
    await expect(shownPhotos(page)).toHaveCount(0);
    expect(readPhotos(ARUN.id)).toHaveLength(0);
  });

  test("AC-ft-23: notes.txt isn't attached, and says so", async ({ page }) => {
    await editArun(page);
    await pickPhotos(page, [{ name: "notes.txt", type: "text/plain" }]);
    await expect(page.getByText(MESSAGE.wrongFormat("notes.txt"))).toBeVisible();
    expect(readPhotos(ARUN.id)).toHaveLength(0);
  });

  test("AC-ft-24: after a rejected upload, the changed contact number still saves", async ({ page }) => {
    await editArun(page);
    await page.getByLabel(FORM.contactNumber, { exact: true }).fill("9800000001");
    await pickPhotos(page, [{ name: "notes.txt", type: "text/plain" }]);
    await expect(page.getByText(MESSAGE.wrongFormat("notes.txt"))).toBeVisible();
    expect((await save(page)).status()).toBe(200);
    expect((await stored(page, ARUN.id)).contactNumber).toBe("9800000001");
  });

  test("AC-ft-132: a 21st photo isn't attached, and says so", async ({ page }) => {
    seedPhotos(ARUN.id, 20);
    await editArun(page);
    await expect(shownPhotos(page)).toHaveCount(20);
    await pickPhotos(page, [{ name: "one.jpg", type: "image/jpeg" }], 0);
    await expect(page.getByText(MESSAGE.tooMany)).toBeVisible();
    expect(readPhotos(ARUN.id)).toHaveLength(20);
  });
});

test.describe("1.7.5 what is stored", () => {
  test.slow(); // a 4,000 x 3,000 photo takes a while to make, compress and upload
  test("AC-ft-160: a 4,000 × 3,000 JPG is shown at 2,048 × 1,536", async ({ page }) => {
    await editArun(page);
    await pickPhotos(page, [{ name: "big.jpg", type: "image/jpeg", width: 4000, height: 3000 }]);
    await expect(shownPhotos(page)).toHaveCount(1);
    expect(await shownSize(page, 0)).toEqual({ width: 2048, height: 1536 });
  });

  test("AC-ft-161: a 1,200 × 800 PNG is shown at 1,200 × 800, not enlarged", async ({ page }) => {
    await editArun(page);
    await pickPhotos(page, [{ name: "small.png", type: "image/png", width: 1200, height: 800 }]);
    await expect(shownPhotos(page)).toHaveCount(1);
    expect(await shownSize(page, 0)).toEqual({ width: 1200, height: 800 });
  });

  test("AC-ft-182: an 8 MB, 4,000 × 3,000 JPG is stored as a JPG of at most 500 KB and 2,048 px", async ({ page }) => {
    await editArun(page);
    await pickPhotos(page, [{ name: "big.jpg", type: "image/jpeg", width: 4000, height: 3000, padToBytes: 8 * 1024 * 1024 }]);
    await expect(shownPhotos(page)).toHaveCount(1);
    const [row] = readPhotos(ARUN.id);
    expect(row!.bytes).toBeLessThanOrEqual(500 * 1024);
    expect(Math.max(row!.width, row!.height)).toBeLessThanOrEqual(2048);
    const file = await page.request.get(`/api/photos/${row!.id}`);
    expect(file.headers()["content-type"]).toBe("image/jpeg");
    expect((await file.body()).byteLength).toBe(row!.bytes);
  });

  test("AC-ft-133: a HEIC photo taken on an iPhone is displayed in Chrome", async ({ page }) => {
    // A real iPhone HEIC, given by the owner (2026-12-13): e2e/fixtures/photos. Chrome can't
    // show HEIC itself, so this proves the 1.7.5 pipeline turns it into a JPG that any
    // supported browser displays (1.7.1).
    await editArun(page);
    const uploaded = page.waitForResponse(
      (r) => r.request().method() === "POST" && /\/api\/people\/[^/]+\/photos$/.test(new URL(r.url()).pathname),
      { timeout: 60_000 },
    );
    await page.setInputFiles("#photo-picker", IPHONE_PHOTO);
    expect((await uploaded).status()).toBe(201);

    await expect(shownPhotos(page)).toHaveCount(1);
    const [row] = readPhotos(ARUN.id);
    expect(row!.bytes).toBeLessThanOrEqual(500 * 1024); // 1.7.5
    expect(Math.max(row!.width, row!.height)).toBeLessThanOrEqual(2048);
    const file = await page.request.get(`/api/photos/${row!.id}`);
    expect(file.headers()["content-type"]).toBe("image/jpeg");

    // The browser really draws it: a picture it couldn't decode has no natural size.
    const size = await shownSize(page, 0);
    expect(size.width).toBe(row!.width);
    expect(size.height).toBe(row!.height);
  });
});

test.describe("1.7.6 storage full", () => {
  test("AC-ft-162: the upload is refused and says storage is full", async ({ page }) => {
    fillPhotoStorage(RAVI.id);
    await editArun(page);
    const codes = await pickPhotos(page, [{ name: "one.jpg", type: "image/jpeg" }]);
    expect(codes).toEqual([507]);
    await expect(page.getByText(MESSAGE.storageFull)).toBeVisible();
    expect(readPhotos(ARUN.id)).toHaveLength(0);
  });

  test("AC-ft-163: after that refusal, the changed contact number still saves", async ({ page }) => {
    fillPhotoStorage(RAVI.id);
    await editArun(page);
    await page.getByLabel(FORM.contactNumber, { exact: true }).fill("9800000004");
    await pickPhotos(page, [{ name: "one.jpg", type: "image/jpeg" }]);
    await expect(page.getByText(MESSAGE.storageFull)).toBeVisible();
    expect((await save(page)).status()).toBe(200);
    expect((await stored(page, ARUN.id)).contactNumber).toBe("9800000004");
  });
});

test.describe("§7.1 photos are private", () => {
  test("AC-ft-110: a copied photo address shows nothing when nobody is signed in", async ({ page, browser }) => {
    await editArun(page);
    await pickPhotos(page, [{ name: "one.jpg", type: "image/jpeg" }]);
    const [row] = readPhotos(ARUN.id);
    const stranger = await browser.newContext();
    const response = await stranger.request.get(`http://127.0.0.1:8787/api/photos/${row!.id}`);
    expect(response.status()).toBe(401);
    expect((await response.body()).byteLength).toBe(0); // no photo in the answer
    await stranger.close();
  });
});
