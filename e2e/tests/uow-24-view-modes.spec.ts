// Three tree views and Expand all / Collapse all in each (Vision Doc 6.3.7, 6.3.9; asked for by
// the owner, 2026-12-15). Not ACs: these are the owner's six scenarios.
//
// The family (every link is a parent or spouse link; nobody is told which family they are in):
//   Gopal Chinchwade -> Ravi Chinchwade; Ravi + Kamal (her father Dattu Jadhav) ->
//     Sachin Chinchwade (1980), Asha Patil (1983), Neha Pawar (1986)
//   Asha + Vijay Patil (his parents Mohan and Lata Patil, his brother Ajay, Ajay's wife Meena,
//     Meena's father Kisan More) -> Rohan Patil (1990), Riya Patil (1993)
//   Rohan + Pooja Shinde (her father Bala Shinde) -> Aarav Patil
//   Neha + Sunil Pawar (his father Ganesh Pawar) -> Om Pawar
import { expect, test, type Page } from "@playwright/test";
import { clearSignInFailures, countPeople, countSpouseLinksOf, resetPeople } from "../fixtures/db.ts";
import { SACHIN, theChinchwades } from "../fixtures/families.ts";
import { signInAsAdmin } from "../fixtures/session.ts";
import { allNodes, chooseView, nodeTag, openTreeOn, spouseLineBetween, treeNode } from "../fixtures/tree.ts";


test.beforeEach(async ({ page }) => {
  clearSignInFailures();
  resetPeople([SACHIN]);
  await signInAsAdmin(page);
});

const CHINCHWADE_VIEW = [
  "Gopal Chinchwade", "Ravi Chinchwade", "Kamal Chinchwade", "Sachin Chinchwade",
  "Asha Patil", "Vijay Patil", "Rohan Patil", "Riya Patil", "Pooja Shinde", "Aarav Patil",
  "Neha Pawar", "Sunil Pawar", "Om Pawar",
];
const HUSBANDS_FAMILIES = ["Mohan Patil", "Lata Patil", "Ajay Patil", "Meena Patil", "Ganesh Pawar"];
const IN_LAWS_OF_IN_LAWS = ["Kisan More"];

async function expectShown(page: Page, names: string[], count: 0 | 1) {
  for (const name of names) await expect(treeNode(page, name), name).toHaveCount(count);
}

const expandAll = (page: Page) => page.getByRole("button", { name: "Expand all" }).click();
const collapseAll = (page: Page) => page.getByRole("button", { name: "Collapse all" }).click();

test.describe("views | 6.3.9 | Surname Family (Option B)", () => {
  test("scenarios 1, 3, 4: married daughters, their husbands and children at every generation, not the husbands' families", async ({ page }) => {
    await theChinchwades(page);
    await openTreeOn(page, SACHIN.id);
    await expect(page.getByRole("radio", { name: "Surname Family" })).toHaveAttribute("aria-checked", "true"); // the default

    await expandAll(page);

    await expectShown(page, CHINCHWADE_VIEW, 1);
    await expectShown(page, [...HUSBANDS_FAMILIES, "Dattu Jadhav", "Bala Shinde", ...IN_LAWS_OF_IN_LAWS], 0);
    await expect(allNodes(page)).toHaveCount(CHINCHWADE_VIEW.length);
    await expect(page.getByTestId("family-name")).toHaveText("Chinchwade family");
    await expect(spouseLineBetween(page, "Asha Patil", "Vijay Patil")).toHaveCount(1);
    await expect(nodeTag(page, "Vijay Patil")).toHaveText("Married in");
    await expect(nodeTag(page, "Asha Patil")).toHaveText("née Chinchwade");
  });

  test("scenario 2: the Patil family shows the same husband and children, with no new records", async ({ page }) => {
    const { vijay } = await theChinchwades(page);
    const before = countPeople();
    await openTreeOn(page, vijay);

    await expandAll(page);

    await expectShown(page, ["Mohan Patil", "Lata Patil", "Vijay Patil", "Ajay Patil", "Meena Patil", "Asha Patil", "Rohan Patil", "Riya Patil", "Pooja Shinde", "Aarav Patil"], 1);
    await expectShown(page, ["Sachin Chinchwade", "Ravi Chinchwade", "Kisan More", "Bala Shinde"], 0);
    await expect(page.getByTestId("family-name")).toHaveText("Patil family");
    await expect(nodeTag(page, "Asha Patil")).toHaveText("Married in");
    expect(countPeople()).toBe(before);
  });
});

test.describe("views | 6.3.9 | Extended Family", () => {
  test("adds the parents and siblings of everyone who married in, one step and no further", async ({ page }) => {
    await theChinchwades(page);
    await openTreeOn(page, SACHIN.id);
    await chooseView(page, "Extended Family");
    await expect(page).toHaveURL(/\?view=extended$/);

    await expandAll(page);

    await expectShown(page, [...CHINCHWADE_VIEW, ...HUSBANDS_FAMILIES, "Dattu Jadhav", "Bala Shinde"], 1);
    await expectShown(page, IN_LAWS_OF_IN_LAWS, 0);
    await expect(nodeTag(page, "Mohan Patil")).toHaveText("Patil family");
    await expect(page.getByLabel(/^Vijay( \S+)? Patil and Ajay( \S+)? Patil are siblings$/)).toHaveCount(1);
  });
});

test.describe("views | 6.3.9 | Relationship", () => {
  test("labels each relative from Sachin's side, and another person can be chosen", async ({ page }) => {
    const { vijay } = await theChinchwades(page);
    await openTreeOn(page, SACHIN.id);
    await chooseView(page, "Relationship");
    await expandAll(page);

    const labels: [string, string][] = [
      ["Ravi Chinchwade", "Father"], ["Kamal Chinchwade", "Mother"], ["Gopal Chinchwade", "Paternal Grandfather"],
      ["Dattu Jadhav", "Maternal Grandfather"], ["Asha Patil", "Sister"], ["Vijay Patil", "Brother-in-law"],
      ["Rohan Patil", "Nephew"], ["Riya Patil", "Niece"], ["Om Pawar", "Nephew"],
    ];
    for (const [name, label] of labels) await expect(nodeTag(page, name), name).toHaveText(label);
    await expect(nodeTag(page, SACHIN.fullName)).toHaveText("Selected");
    await expectShown(page, ["Mohan Patil", "Pooja Shinde", "Aarav Patil"], 0); // not related by a name

    await treeNode(page, "Vijay Patil").getByRole("button", { name: "Show their family" }).click();
    await expect(page).toHaveURL(new RegExp(`/tree/${vijay}\\?view=relationship$`));
    await expect(nodeTag(page, "Asha Patil")).toHaveText("Wife");
    await expect(nodeTag(page, "Mohan Patil")).toHaveText("Father");
  });
});

test.describe("views | 6.3.7, 6.3.9 | switching views and collapsing", () => {
  test("scenarios 5, 6: each person once in every view; Collapse all changes nothing stored", async ({ page }) => {
    const { asha, vijay } = await theChinchwades(page);
    const people = countPeople();
    const links = countSpouseLinksOf(asha) + countSpouseLinksOf(vijay);
    await openTreeOn(page, SACHIN.id);

    for (const view of ["Surname Family", "Extended Family", "Relationship", "Surname Family"] as const) {
      await chooseView(page, view);
      await expandAll(page);
      await expect(treeNode(page, "Asha Patil")).toHaveCount(1);
      const names = await allNodes(page).evaluateAll((nodes) => nodes.map((n) => n.getAttribute("aria-label")));
      expect(new Set(names).size, view).toBe(names.length);
      await expect(treeNode(page, SACHIN.fullName)).toHaveCount(1);
    }

    await collapseAll(page);
    await expectShown(page, ["Gopal Chinchwade", "Rohan Patil", "Aarav Patil"], 0);
    // As the tree opens: Sachin's parents and sisters, each sister with her husband (6.3.6).
    await expectShown(page, ["Sachin Chinchwade", "Ravi Chinchwade", "Kamal Chinchwade", "Asha Patil", "Vijay Patil", "Neha Pawar"], 1);
    expect(countPeople()).toBe(people);
    expect(countSpouseLinksOf(asha) + countSpouseLinksOf(vijay)).toBe(links);

    await expandAll(page); // the relationships are all still there
    await expectShown(page, CHINCHWADE_VIEW, 1);
  });
});
