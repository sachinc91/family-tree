// UOW-05 — Person record: dates, status, map link, story
// Written test-first (2026-12-13) from Vision Doc v0.18 §14, before any implementation.
// Depth: exactly the ACs (owner, 2026-12-13). A Then with independent outcomes is split.
//
// Partial coverage, by design of the unit order: many of these ACs end in "View details
// shows ...", and View details is UOW-12. Here they check what this unit owns: the value
// is saved as entered and comes back on the form. The "shown on View details" half
// (including the clickable map link of AC-ft-9 and 208, 1.5.4) belongs with UOW-12.
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, resetPeople } from "../fixtures/db.ts";
import {
  dateBoxes,
  fillDate,
  openAddPerson,
  openEdit,
  save,
  saveNew,
  stored,
  updateThroughApi,
  watchDialogs,
} from "../fixtures/person-form.ts";
import { signIn, signInAsAdmin } from "../fixtures/session.ts";
import { ADMIN, ARUN, FORM, PERSON_MESSAGES, SEEDED_PERSON, TEXT } from "../fixtures/test-data.ts";

const SEED = [SEEDED_PERSON, ARUN] as const;

test.beforeEach(() => {
  clearSignInFailures();
  resetPeople(SEED);
});

async function startAsha(page: Page) {
  await openAddPerson(page);
  await page.getByLabel(FORM.fullName).fill("Asha Rao");
  await page.getByRole("radio", { name: FORM.female, exact: true }).check();
}

const status = (page: Page, which: string) => page.getByRole("radio", { name: which, exact: true });

// ---------------------------------------------------------------------------
// Dates (1.4, §8.3)

test.describe("AC-ft-6 / 7 / 8 | 1.4 | SC-2 — birth date full, year-only, unknown", () => {
  test("AC-ft-6: a full birth date 15/06/1950 saves and comes back as 15/06/1950", async ({ page }) => {
    await startAsha(page);
    await fillDate(page, FORM.birthDate, { day: 15, month: 6, year: 1950 });
    const id = await saveNew(page);
    expect((await stored(page, id)).birthDate).toEqual({ year: 1950, month: 6, day: 15 });
    await openEdit(page, id, "Asha Rao", { signedIn: true });
    const boxes = dateBoxes(page, FORM.birthDate);
    await expect(boxes.day).toHaveValue("15");
    await expect(boxes.month).toHaveValue("6");
    await expect(boxes.year).toHaveValue("1950");
  });

  test("AC-ft-7: a year-only birth date 1950 saves with no day or month", async ({ page }) => {
    await startAsha(page);
    await fillDate(page, FORM.birthDate, { year: 1950 });
    const id = await saveNew(page);
    expect((await stored(page, id)).birthDate).toEqual({ year: 1950, month: null, day: null });
    await openEdit(page, id, "Asha Rao", { signedIn: true });
    const boxes = dateBoxes(page, FORM.birthDate);
    await expect(boxes.day).toHaveValue("");
    await expect(boxes.month).toHaveValue("");
    await expect(boxes.year).toHaveValue("1950");
  });

  test("AC-ft-8: an unknown birth date saves with no birth date", async ({ page }) => {
    await startAsha(page);
    await expect(dateBoxes(page, FORM.birthDate).year).toHaveValue("");
    const id = await saveNew(page);
    expect((await stored(page, id)).birthDate).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Map location link (1.5)

test.describe("AC-ft-9 | 1.5.2, 1.5.4 | SC-22 | happy — pasting a map link (partial: the clickable link is UOW-12)", () => {
  test('AC-ft-9: "https://maps.app.goo.gl/abc123" is saved as the link', async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.mapLink).fill("https://maps.app.goo.gl/abc123");
    expect((await save(page)).status()).toBe(200);
    expect((await stored(page, ARUN.id)).mapLink).toBe("https://maps.app.goo.gl/abc123");
  });
});

test.describe("AC-ft-10 | 1.5.3 | SC-22 | happy — an http:// link", () => {
  test('AC-ft-10: "http://maps.google.com/?q=Pune" is accepted and saved', async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.mapLink).fill("http://maps.google.com/?q=Pune");
    expect((await save(page)).status()).toBe(200);
    expect((await stored(page, ARUN.id)).mapLink).toBe("http://maps.google.com/?q=Pune");
  });
});

test.describe('AC-ft-11 | 1.5.3 | SC-22 | negative — "near the old temple" as a map link', () => {
  // Given Arun's record has no map link saved (the seed has none).
  test("AC-ft-11a: the value isn't saved as the map link", async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.mapLink).fill("near the old temple");
    await save(page);
    await expect(page.getByText(PERSON_MESSAGES.mapLinkFormat, { exact: true })).toBeVisible();
    expect((await stored(page, ARUN.id)).mapLink).toBeNull();
  });

  test("AC-ft-11b: the web-link message is shown", async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.mapLink).fill("near the old temple");
    await save(page);
    await expect(page.getByText(PERSON_MESSAGES.mapLinkFormat, { exact: true })).toBeVisible();
  });
});

test.describe("AC-ft-208 | 1.5.1 | SC-22 | happy — address and map link together (partial: View details is UOW-12)", () => {
  test("AC-ft-208: both the address and the link are saved", async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.homeAddress).fill("Flat 4, Shanti Niwas, Pune 411001");
    await page.getByLabel(FORM.mapLink).fill("https://maps.app.goo.gl/abc123");
    expect((await save(page)).status()).toBe(200);
    const arun = await stored(page, ARUN.id);
    expect(arun.homeAddress).toBe("Flat 4, Shanti Niwas, Pune 411001");
    expect(arun.mapLink).toBe("https://maps.app.goo.gl/abc123");
  });
});

// ---------------------------------------------------------------------------
// Status and death date (1.6)

test.describe("AC-ft-12 | 1.6 | SC-3 | happy — status left alone", () => {
  test("AC-ft-12: Asha Rao's status is alive", async ({ page }) => {
    await startAsha(page);
    const id = await saveNew(page);
    expect((await stored(page, id)).status).toBe("ALIVE");
  });
});

test.describe("AC-ft-13 | 1.6.1 | SC-3 | happy — deceased with no death date", () => {
  test("AC-ft-13: the record saves as deceased with no death date", async ({ page }) => {
    await startAsha(page);
    await status(page, FORM.deceased).check();
    const id = await saveNew(page);
    const asha = await stored(page, id);
    expect(asha.status).toBe("DECEASED");
    expect(asha.deathDate).toBeNull();
  });
});

test.describe("AC-ft-14 | 1.6.1 | SC-3 | edge — deceased with a death date (partial: View details is UOW-12)", () => {
  test("AC-ft-14: born 15/06/1932, death date 02/03/1998 saves and comes back", async ({ page }) => {
    await startAsha(page);
    await fillDate(page, FORM.birthDate, { day: 15, month: 6, year: 1932 });
    await status(page, FORM.deceased).check();
    await fillDate(page, FORM.deathDate, { day: 2, month: 3, year: 1998 });
    const id = await saveNew(page);
    expect((await stored(page, id)).deathDate).toEqual({ year: 1998, month: 3, day: 2 });
    await openEdit(page, id, "Asha Rao", { signedIn: true });
    const boxes = dateBoxes(page, FORM.deathDate);
    await expect(boxes.day).toHaveValue("2");
    await expect(boxes.month).toHaveValue("3");
    await expect(boxes.year).toHaveValue("1998");
  });
});

test.describe("AC-ft-15 | 1.6.2 | SC-3 | negative — no death date while alive", () => {
  test("AC-ft-15: with Arun alive, there is no way to enter a death date", async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await expect(status(page, FORM.alive)).toBeChecked();
    await expect(page.getByRole("group", { name: FORM.deathDate })).toHaveCount(0);
    await expect(page.getByText(FORM.deathDate)).toHaveCount(0);
  });
});

test.describe("AC-ft-16 | 1.6.2 | SC-3 | negative — changing a deceased person to alive", () => {
  test("AC-ft-16: Asha (deceased, died 02/03/1998) saved as alive has no death date", async ({ page }) => {
    // Given "Asha Rao" is deceased with death date 02/03/1998.
    await startAsha(page);
    const id = await saveNew(page);
    await updateThroughApi(page, id, { status: "DECEASED", deathDate: { year: 1998, month: 3, day: 2 } });
    await openEdit(page, id, "Asha Rao", { signedIn: true });
    await expect(dateBoxes(page, FORM.deathDate).year).toHaveValue("1998");

    // When the admin changes her status to alive and saves.
    await status(page, FORM.alive).check();
    expect((await save(page)).status()).toBe(200);

    // Then the record saves as alive with no death date.
    const asha = await stored(page, id);
    expect(asha.status).toBe("ALIVE");
    expect(asha.deathDate).toBeNull();
  });
});

test.describe("AC-ft-17 | 1.6.4 | — | negative — the site never changes a status by itself", () => {
  test("AC-ft-17: Asha (born 1880, alive) is still alive after signing out and back in", async ({ page }) => {
    // Given "Asha Rao" is saved with birth year 1880 and status alive.
    await startAsha(page);
    await fillDate(page, FORM.birthDate, { year: 1880 });
    const id = await saveNew(page);

    // When the admin signs out, signs back in, and opens her record without editing it.
    await page.goto("/");
    await page.getByRole("button", { name: TEXT.signOutButton }).click();
    await expect(page.getByRole("button", { name: TEXT.signInButton })).toBeVisible();
    await signIn(page, ADMIN.username, ADMIN.password);
    await openEdit(page, id, "Asha Rao", { signedIn: true });

    // Then her status is still alive.
    await expect(status(page, FORM.alive)).toBeChecked();
    expect((await stored(page, id)).status).toBe("ALIVE");
  });
});

// ---------------------------------------------------------------------------
// Story (1.8)

test.describe("AC-ft-25 | 1.8 | SC-29 | happy — a story (partial: View details is UOW-12)", () => {
  test("AC-ft-25: the story is saved exactly as entered", async ({ page }) => {
    const story = "Grew up in Nashik and moved to Pune in 2001.";
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.story).fill(story);
    expect((await save(page)).status()).toBe(200);
    expect((await stored(page, ARUN.id)).story).toBe(story);
  });
});

test.describe("AC-ft-26 / 27 / 135 / 136 | 1.8.1, 1.8.2 | SC-29 — story length", () => {
  test("AC-ft-26: a story of exactly 2,000 characters is saved with all 2,000", async ({ page }) => {
    const story = "s".repeat(2000);
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.story).fill(story);
    expect((await save(page)).status()).toBe(200);
    expect((await stored(page, ARUN.id)).story).toBe(story);
  });

  test("AC-ft-27: a story of 2,001 characters saves as exactly the first 2,000", async ({ page }) => {
    const story = "a".repeat(2000) + "Z";
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.story).fill(story);
    expect((await save(page)).status()).toBe(200);
    expect((await stored(page, ARUN.id)).story).toBe("a".repeat(2000));
  });

  test('AC-ft-135: after saving 2,001 characters, "Story was shortened to 2,000 characters." is shown', async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.story).fill("b".repeat(2001));
    expect((await save(page)).status()).toBe(200);
    await expect(page.getByText(PERSON_MESSAGES.storyShortened, { exact: true })).toBeVisible();
  });

  test('AC-ft-136: after saving exactly 2,000 characters, no "shortened" notice is shown', async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.story).fill("c".repeat(2000));
    expect((await save(page)).status()).toBe(200);
    // Wait for the save to finish showing its result: the form closes.
    await expect(page.getByRole("button", { name: FORM.save })).toHaveCount(0);
    await expect(page.getByText(/shortened/i)).toHaveCount(0);
  });
});

test.describe("AC-ft-32 | 1.9, 1.8.3 | SC-34 | security — markup in the story (partial: View details is UOW-12)", () => {
  const story = "<script>alert('x')</script> **bold**";

  test("AC-ft-32a: the story is saved and comes back exactly as typed", async ({ page }) => {
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.story).fill(story);
    expect((await save(page)).status()).toBe(200);
    expect((await stored(page, ARUN.id)).story).toBe(story);
    await openEdit(page, ARUN.id, ARUN.fullName, { signedIn: true });
    await expect(page.getByLabel(FORM.story)).toHaveValue(story);
  });

  test("AC-ft-32b: no script runs and no formatting is applied", async ({ page }) => {
    const dialogs = watchDialogs(page);
    await openEdit(page, ARUN.id, ARUN.fullName);
    await page.getByLabel(FORM.story).fill(story);
    expect((await save(page)).status()).toBe(200);
    await openEdit(page, ARUN.id, ARUN.fullName, { signedIn: true });
    await expect(page.getByLabel(FORM.story)).toHaveValue(story);
    await expect(page.locator("strong, b")).toHaveCount(0);
    expect(dialogs).toEqual([]);
  });
});
