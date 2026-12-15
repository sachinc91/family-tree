// UOW-11 — Expand, collapse and drawing each person once
// Written test-first (2026-12-13) from Vision Doc v0.18 §14. Depth: exactly the ACs (owner).
//
// Partial coverage:
// - "The admin signs in" (AC-ft-199) needs the own record (UOW-16); here the tree is opened
//   centered on Arun at /tree/<id>, which is how every UOW-10/11 test starts.
// - AC-ft-74's "removes Arun's father link" is done through the API (the form's remove
//   button is covered by UOW-06); this test checks what the tree then shows.
//
// Family used by most tests (Ravi is Arun's father):
//   Gopal + Kamala -> Ravi;  Ravi + Sita -> Arun, Meera, Kiran;  Ravi and Sita are spouses.
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, countPeople, resetPeople } from "../fixtures/db.ts";
import {
  createThroughApi,
  openEdit,
  pickParent,
  save,
  searchNames,
  setSpousesThroughApi,
  updateThroughApi,
} from "../fixtures/person-form.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { allNodes, chooseView, openTreeOn, spouseLineBetween, treeLine, treeNode } from "../fixtures/tree.ts";
import { ARUN, SEEDED_PERSON as RAVI, SITA, TREE } from "../fixtures/test-data.ts";

test.beforeEach(async ({ page }) => {
  clearSignInFailures();
  resetPeople([RAVI, ARUN, SITA]);
  await signInAsAdmin(page);
});

const person = (fullName: string) => ({ id: "", fullName });
const expandButton = (page: Page, name: string) => treeNode(page, name).getByRole("button", { name: "Expand", exact: true });
const collapseButton = (page: Page, name: string) => treeNode(page, name).getByRole("button", { name: "Collapse", exact: true });

/** Gopal and Kamala are Ravi's parents; Arun, Meera and Kiran are Ravi and Sita's children. */
async function theMehtaFamily(page: Page) {
  const gopal = await createThroughApi(page, { fullName: "Gopal Mehta", gender: "MALE" });
  const kamala = await createThroughApi(page, { fullName: "Kamala Mehta", gender: "FEMALE" });
  await updateThroughApi(page, RAVI.id, { father: { ...person("Gopal Mehta"), id: gopal }, mother: { ...person("Kamala Mehta"), id: kamala } });
  const children = { father: { id: RAVI.id, fullName: RAVI.fullName }, mother: { id: SITA.id, fullName: SITA.fullName } };
  await updateThroughApi(page, ARUN.id, { ...children, birthDate: { year: 1980, month: 1, day: 10 } });
  const meera = await createThroughApi(page, { fullName: "Meera Mehta", gender: "FEMALE", birthDate: { year: 1983, month: null, day: null }, father: { id: RAVI.id }, mother: { id: SITA.id } });
  const kiran = await createThroughApi(page, { fullName: "Kiran Mehta", gender: "MALE", birthDate: { year: 1985, month: null, day: null }, father: { id: RAVI.id }, mother: { id: SITA.id } });
  await setSpousesThroughApi(page, RAVI.id, [{ id: SITA.id, status: "CURRENT" }]);
  return { gopal, kamala, meera, kiran };
}

// ---------------------------------------------------------------------------------------
// 6.3: expand and collapse
// ---------------------------------------------------------------------------------------

test.describe("AC-ft-95 | 6.3.1 | SC-14 | happy — expand shows parents, spouse and children", () => {
  test("AC-ft-95: expanding Ravi shows Gopal, Kamala, Sita, Arun, Meera and Kiran", async ({ page }) => {
    await theMehtaFamily(page);
    await openTreeOn(page, ARUN.id);
    await expect(treeNode(page, "Gopal Mehta")).toHaveCount(0); // Given: not shown yet

    await expandButton(page, RAVI.fullName).click();

    for (const name of ["Gopal Mehta", "Kamala Mehta", SITA.fullName, ARUN.fullName, "Meera Mehta", "Kiran Mehta"]) {
      await expect(treeNode(page, name)).toHaveCount(1);
    }
    await expect(collapseButton(page, RAVI.fullName)).toBeVisible();
  });
});

test.describe("AC-ft-96 | 6.3.2, 6.3.4 | SC-14 | happy — collapse keeps what another expanded node shows", () => {
  test.beforeEach(async ({ page }) => {
    await theMehtaFamily(page);
    await openTreeOn(page, ARUN.id);
    await expandButton(page, RAVI.fullName).click();
    await expect(treeNode(page, "Gopal Mehta")).toHaveCount(1); // Given: Ravi is expanded
    await collapseButton(page, RAVI.fullName).click();
  });

  test("AC-ft-96a: Gopal and Kamala are hidden again", async ({ page }) => {
    await expect(treeNode(page, "Gopal Mehta")).toHaveCount(0);
    await expect(treeNode(page, "Kamala Mehta")).toHaveCount(0);
  });

  test("AC-ft-96b: Arun, Meera, Kiran and Sita stay, because Arun's expanded node still shows them", async ({ page }) => {
    for (const name of [ARUN.fullName, "Meera Mehta", "Kiran Mehta", SITA.fullName]) {
      await expect(treeNode(page, name)).toHaveCount(1);
    }
    await expect(expandButton(page, RAVI.fullName)).toBeVisible();
  });
});

test.describe("AC-ft-97 | 6.3.2, 6.3.4 | SC-14 | edge — collapse hides people expanded further out", () => {
  test("AC-ft-97: collapsing Ravi hides Gopal, Kamala and Gopal's father; Arun's people stay", async ({ page }) => {
    const { gopal } = await theMehtaFamily(page);
    const hari = await createThroughApi(page, { fullName: "Hari Mehta", gender: "MALE" });
    await updateThroughApi(page, gopal, { father: { id: hari, fullName: "Hari Mehta" } });
    await openTreeOn(page, ARUN.id);
    await expandButton(page, RAVI.fullName).click();
    await expandButton(page, "Gopal Mehta").click();
    await expect(treeNode(page, "Hari Mehta")).toHaveCount(1); // Given: both are expanded

    await collapseButton(page, RAVI.fullName).click();

    for (const name of ["Gopal Mehta", "Kamala Mehta", "Hari Mehta"]) await expect(treeNode(page, name)).toHaveCount(0);
    for (const name of [ARUN.fullName, RAVI.fullName, SITA.fullName, "Meera Mehta", "Kiran Mehta"]) {
      await expect(treeNode(page, name)).toHaveCount(1);
    }
  });
});

test.describe("AC-ft-199 | 6.3.5 | SC-14 | happy — the center starts expanded", () => {
  test('AC-ft-199: the tree is centered on Arun and his button shows "−"', async ({ page }) => {
    await openTreeOn(page, ARUN.id);
    await expect(treeNode(page, ARUN.fullName).getByRole("button", { name: "Collapse", exact: true })).toHaveText("−");
  });
});

// ---------------------------------------------------------------------------------------
// "Expand all" (asked for by the owner, 2026-12-15). Not an AC.
// ---------------------------------------------------------------------------------------

// Since 6.3.9 (2026-12-15) Expand all follows the view: an in-law's father shows only in the
// Extended Family view, so this test uses that view. uow-24-view-modes covers the others.
test.describe("expand all | 6.3.7 | everyone in the Extended Family view", () => {
  test("shows relatives at any distance, spouses and in-laws, then collapses back", async ({ page }) => {
    const { gopal } = await theMehtaFamily(page);
    const hari = await createThroughApi(page, { fullName: "Hari Mehta", gender: "MALE" });
    await updateThroughApi(page, gopal, { father: { id: hari, fullName: "Hari Mehta" } });
    // Arun's wife and her father: an in-law two links away from anyone the center shows.
    const mohan = await createThroughApi(page, { fullName: "Mohan Shah", gender: "MALE" });
    const priya = await createThroughApi(page, { fullName: "Priya Shah", gender: "FEMALE", father: { id: mohan } });
    await setSpousesThroughApi(page, ARUN.id, [{ id: priya, status: "CURRENT" }]);
    await createThroughApi(page, { fullName: "Nobody Linked", gender: "MALE" });
    await openTreeOn(page, ARUN.id);
    await expect(treeNode(page, "Mohan Shah")).toHaveCount(0);
    await chooseView(page, "Extended Family");

    await page.getByRole("button", { name: "Expand all" }).click();

    for (const name of ["Hari Mehta", "Gopal Mehta", "Kamala Mehta", RAVI.fullName, SITA.fullName, "Priya Shah", "Mohan Shah"]) {
      await expect(treeNode(page, name)).toHaveCount(1);
    }
    await expect(allNodes(page)).toHaveCount(10); // not the unlinked person
    await expect(expandButton(page, RAVI.fullName)).toHaveCount(0);
    await expect(spouseLineBetween(page, ARUN.fullName, "Priya Shah")).toHaveCount(1);
    // Each wife is directly beside her husband, with nobody in between. Retried, because the
    // view is still being fitted when the cards first appear.
    for (const [husband, wife] of [[ARUN.fullName, "Priya Shah"], [RAVI.fullName, SITA.fullName]]) {
      await expect(async () => {
        const left = (await treeNode(page, husband!).boundingBox())!;
        const right = (await treeNode(page, wife!).boundingBox())!;
        expect(right.y).toBeCloseTo(left.y, 0);
        expect(right.x).toBeGreaterThan(left.x + left.width);
        expect(right.x - (left.x + left.width)).toBeLessThan(left.width / 2);
      }).toPass({ timeout: 5000 });
    }

    await page.getByRole("button", { name: "Collapse all" }).click();

    await expect(treeNode(page, "Mohan Shah")).toHaveCount(0);
    await expect(treeNode(page, "Gopal Mehta")).toHaveCount(0);
    await expect(treeNode(page, "Priya Shah")).toHaveCount(1); // Arun is still expanded
  });
});

test.describe("spouses | 6.3.6 | everyone on screen has their husband or wife beside them", () => {
  test("a sibling's wife shows without expanding him, but not her parents", async ({ page }) => {
    const { kiran } = await theMehtaFamily(page);
    const mohan = await createThroughApi(page, { fullName: "Mohan Shah", gender: "MALE" });
    const neha = await createThroughApi(page, { fullName: "Neha Shah", gender: "FEMALE", father: { id: mohan } });
    await setSpousesThroughApi(page, kiran, [{ id: neha, status: "CURRENT" }]);

    await openTreeOn(page, ARUN.id);

    await expect(treeNode(page, "Neha Shah")).toHaveCount(1);
    await expect(spouseLineBetween(page, "Kiran Mehta", "Neha Shah")).toHaveCount(1);
    await expect(treeNode(page, "Mohan Shah")).toHaveCount(0);
    // Owner, 2026-12-15: a married woman has no expand button (her husband's card has the links);
    // her own family is one tap away through "Show their family".
    await expect(expandButton(page, "Neha Shah")).toHaveCount(0);
    await treeNode(page, "Neha Shah").getByRole("button", { name: "Show their family" }).click();
    await expect(treeNode(page, "Mohan Shah")).toHaveCount(1);
  });

  test("6.3.8: pressing + on a top parent with nobody new to show says so", async ({ page }) => {
    await theMehtaFamily(page);
    await updateThroughApi(page, RAVI.id, { father: null, mother: null });
    await openTreeOn(page, ARUN.id);

    // Ravi's wife and children are all shown by Arun already.
    await expect(expandButton(page, RAVI.fullName)).toHaveAttribute("title", "No one more to show");
    await expandButton(page, RAVI.fullName).click();

    await expect(page.getByRole("status")).toHaveText(`Everyone directly related to ${RAVI.fullName} is already on the tree.`);
    await expect(collapseButton(page, RAVI.fullName)).toBeVisible();
  });

  test("the center's wife stays when the center is collapsed", async ({ page }) => {
    await theMehtaFamily(page);
    await openTreeOn(page, RAVI.id);
    await collapseButton(page, RAVI.fullName).click();

    await expect(treeNode(page, ARUN.fullName)).toHaveCount(0);
    await expect(treeNode(page, SITA.fullName)).toHaveCount(1);
    await expect(spouseLineBetween(page, RAVI.fullName, SITA.fullName)).toHaveCount(1);
  });
});

test.describe("cards | 6.3 | the lines meet every card", () => {
  test("a long name doesn't make its card taller than the others", async ({ page }) => {
    await theMehtaFamily(page);
    const wife = await createThroughApi(page, { fullName: "Venkatalakshmi Subramaniam-Chandrasekharan", gender: "FEMALE" });
    await setSpousesThroughApi(page, ARUN.id, [{ id: wife, status: "CURRENT" }]);
    await openTreeOn(page, ARUN.id);
    await expect(treeNode(page, "Kiran Mehta")).toHaveCount(1);

    await expect(async () => {
      const boxes = await Promise.all((await allNodes(page).all()).map((n) => n.boundingBox()));
      expect(new Set(boxes.map((b) => Math.round(b!.height))).size).toBe(1);
    }).toPass({ timeout: 5000 });
  });
});

// ---------------------------------------------------------------------------------------
// Regressions found on the live site (2026-12-14): a press that did nothing. Not ACs.
// ---------------------------------------------------------------------------------------

test.describe("regression | 6.3 | the buttons answer every press", () => {
  test("a click still counts when the mouse moves a little during it", async ({ page }) => {
    await theMehtaFamily(page);
    await openTreeOn(page, ARUN.id);
    const pressWhileMoving = async (button: ReturnType<typeof expandButton>) => {
      const box = (await button.boundingBox())!;
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 5, y + 3);
      await page.mouse.up();
    };

    await pressWhileMoving(expandButton(page, RAVI.fullName));
    await expect(treeNode(page, "Gopal Mehta")).toHaveCount(1);
    await pressWhileMoving(collapseButton(page, RAVI.fullName));
    await expect(treeNode(page, "Gopal Mehta")).toHaveCount(0);
    await pressWhileMoving(treeNode(page, RAVI.fullName).getByRole("button", { name: "View details" }));
    await expect(page.getByTestId("tree-node")).toHaveCount(0); // the record opened
  });

  test("one failed request is tried again without another press", async ({ page }) => {
    await theMehtaFamily(page);
    await openTreeOn(page, ARUN.id);
    await page.route(`**/api/people/${RAVI.id}/around*`, (route) => route.fulfill({ status: 500 }), { times: 1 });
    await expandButton(page, RAVI.fullName).click();
    await expect(treeNode(page, "Gopal Mehta")).toHaveCount(1);
  });

  test('when the relatives can\'t be fetched the button returns to "+", and pressing it asks again', async ({ page }) => {
    await theMehtaFamily(page);
    await openTreeOn(page, ARUN.id);
    const around = `**/api/people/${RAVI.id}/around*`;
    await page.route(around, (route) => route.abort());
    await expandButton(page, RAVI.fullName).click();
    await expect(collapseButton(page, RAVI.fullName)).toHaveAttribute("aria-busy", "true");
    await expect(expandButton(page, RAVI.fullName)).toBeVisible();

    await page.unroute(around);
    await expandButton(page, RAVI.fullName).click();
    await expect(treeNode(page, "Gopal Mehta")).toHaveCount(1);
    await expect(collapseButton(page, RAVI.fullName)).toBeVisible();
  });
});

// ---------------------------------------------------------------------------------------
// 6.3.3: each person is drawn once
// ---------------------------------------------------------------------------------------

test.describe("AC-ft-197 | 6.3.3 | SC-14 | edge — the center reappearing as a child", () => {
  test("AC-ft-197: expanding Ravi draws Arun once, joined to Ravi by a parent line", async ({ page }) => {
    await theMehtaFamily(page);
    await openTreeOn(page, ARUN.id);
    await expandButton(page, RAVI.fullName).click();
    await expect(treeNode(page, "Gopal Mehta")).toHaveCount(1);

    await expect(treeNode(page, ARUN.fullName)).toHaveCount(1);
    await expect(treeLine(page, TREE.parentLine(RAVI.fullName, "father", ARUN.fullName))).toHaveCount(1);
  });
});

test.describe("AC-ft-198 | 6.3.3 | SC-14 | edge — cousins who are married", () => {
  test("AC-ft-198: Vikram and Sita are each drawn once, with the extra lines", async ({ page }) => {
    // Meera's parents are Ravi and Sita. Sita's sister Uma is Vikram's mother; Vikram is Meera's spouse.
    const hari = await createThroughApi(page, { fullName: "Hari Joshi", gender: "MALE" });
    const lata = await createThroughApi(page, { fullName: "Lata Joshi", gender: "FEMALE" });
    const joshis = { father: { id: hari, fullName: "Hari Joshi" }, mother: { id: lata, fullName: "Lata Joshi" } };
    await updateThroughApi(page, SITA.id, joshis);
    const uma = await createThroughApi(page, { fullName: "Uma Joshi", gender: "FEMALE", father: { id: hari }, mother: { id: lata } });
    const vikram = await createThroughApi(page, {
      fullName: "Vikram Rao",
      gender: "MALE",
      birthDate: { year: 1980, month: null, day: null },
      mother: { id: uma },
    });
    const meera = await createThroughApi(page, { fullName: "Meera Mehta", gender: "FEMALE", father: { id: RAVI.id }, mother: { id: SITA.id } });
    await setSpousesThroughApi(page, meera, [{ id: vikram, status: "CURRENT" }]);

    await openTreeOn(page, meera);
    await expect(treeNode(page, "Vikram Rao")).toHaveCount(1); // Given: shown as her spouse
    await expandButton(page, "Vikram Rao").click();
    await expect(treeNode(page, "Uma Joshi")).toHaveCount(1);
    await expandButton(page, "Uma Joshi").click();
    await expect(treeNode(page, "Hari Joshi")).toHaveCount(1);

    await expect(treeNode(page, "Vikram Rao")).toHaveCount(1);
    await expect(spouseLineBetween(page, "Meera Mehta", "Vikram Rao")).toHaveCount(1);
    await expect(treeLine(page, TREE.parentLine("Uma Joshi", "mother", "Vikram Rao"))).toHaveCount(1);
    await expect(treeNode(page, SITA.fullName)).toHaveCount(1);
  });
});

test.describe("AC-ft-206 | 6.3.1 | SC-14 | happy — expanding a sibling", () => {
  test("AC-ft-206: expanding Kiran shows Ravi, Arun and Meera, each once", async ({ page }) => {
    await theMehtaFamily(page);
    await openTreeOn(page, ARUN.id);
    await expect(treeNode(page, "Kiran Mehta")).toHaveCount(1); // Given: shown as Arun's brother

    await expandButton(page, "Kiran Mehta").click();

    for (const name of [RAVI.fullName, ARUN.fullName, "Meera Mehta", "Kiran Mehta"]) {
      await expect(treeNode(page, name)).toHaveCount(1);
    }
  });
});

// ---------------------------------------------------------------------------------------
// 6.6.5: left to right, oldest first
// ---------------------------------------------------------------------------------------

test.describe("AC-ft-210 | 6.6.5 | SC-14 | happy — children are drawn oldest first", () => {
  test("AC-ft-210: Arun (1980), Meera (1983), Kiran (1985) are drawn left to right", async ({ page }) => {
    await theMehtaFamily(page);
    await openTreeOn(page, ARUN.id);
    await expandButton(page, RAVI.fullName).click();
    await expect(treeNode(page, "Kiran Mehta")).toHaveCount(1);

    const left = async (name: string) => (await treeNode(page, name).boundingBox())!.x;
    expect(await left(ARUN.fullName)).toBeLessThan(await left("Meera Mehta"));
    expect(await left("Meera Mehta")).toBeLessThan(await left("Kiran Mehta"));
  });
});

// ---------------------------------------------------------------------------------------
// 3.2: linking joins branches without duplicating people
// ---------------------------------------------------------------------------------------

test.describe("AC-ft-68 | 3.2 | SC-9 | end-to-end — setting a father joins two branches", () => {
  test("AC-ft-68: after Ravi is set as Arun's father, expanding Ravi shows Gopal and Kamala", async ({ page }) => {
    // Given Arun has mother Sita and no father; Ravi and his parents exist, not linked to Arun.
    await updateThroughApi(page, ARUN.id, { mother: { id: SITA.id, fullName: SITA.fullName } });
    const gopal = await createThroughApi(page, { fullName: "Gopal Mehta", gender: "MALE" });
    const kamala = await createThroughApi(page, { fullName: "Kamala Mehta", gender: "FEMALE" });
    await updateThroughApi(page, RAVI.id, { father: { id: gopal, fullName: "Gopal Mehta" }, mother: { id: kamala, fullName: "Kamala Mehta" } });

    // When the admin sets Ravi as Arun's father, and expands Ravi from Arun's view.
    await openEdit(page, ARUN.id, ARUN.fullName, { signedIn: true });
    await pickParent(page, "Father", RAVI.fullName);
    await save(page);
    await openTreeOn(page, ARUN.id);
    await expandButton(page, RAVI.fullName).click();

    // Then Gopal and Kamala are Ravi's parents, in one connected tree.
    await expect(treeNode(page, "Gopal Mehta")).toHaveCount(1);
    await expect(treeNode(page, "Kamala Mehta")).toHaveCount(1);
    await expect(treeLine(page, TREE.parentLine("Gopal Mehta", "father", RAVI.fullName))).toHaveCount(1);
    await expect(treeLine(page, TREE.parentLine("Kamala Mehta", "mother", RAVI.fullName))).toHaveCount(1);
    await expect(allNodes(page)).toHaveCount(5); // Arun, Sita, Ravi, Gopal, Kamala
  });
});

test.describe("AC-ft-69 | 3.2 | SC-9 | end-to-end — picking an existing person adds no one", () => {
  test("AC-ft-69: the tree still has N people, and one Ravi Mehta is found", async ({ page }) => {
    const before = countPeople(); // N, including Ravi; Arun has no father
    await openEdit(page, ARUN.id, ARUN.fullName, { signedIn: true });
    await pickParent(page, "Father", RAVI.fullName);
    await save(page);

    expect(countPeople()).toBe(before);
    // His children's names hold "Ravi Mehta" too, so count the people who are called that.
    expect((await searchNames(page, "Ravi Mehta")).filter((n) => n === "Ravi Mehta")).toEqual(["Ravi Mehta"]);
  });
});

test.describe("AC-ft-74 | 3.5, 2.5 | SC-25 | end-to-end — removing a father link", () => {
  test("AC-ft-74: Kiran is no longer shown as Arun's sibling", async ({ page }) => {
    // Given Arun and Kiran are siblings only through their father Ravi (Kiran has no mother).
    await updateThroughApi(page, ARUN.id, { father: { id: RAVI.id, fullName: RAVI.fullName } });
    await createThroughApi(page, { fullName: "Kiran Mehta", gender: "MALE", father: { id: RAVI.id } });
    await openTreeOn(page, ARUN.id);
    await expect(treeNode(page, "Kiran Mehta")).toHaveCount(1);

    // When the father link is removed, saved, and Arun is expanded (the tree is opened again).
    await updateThroughApi(page, ARUN.id, { father: null });
    await openTreeOn(page, ARUN.id);

    await expect(treeNode(page, "Kiran Mehta")).toHaveCount(0);
  });
});
