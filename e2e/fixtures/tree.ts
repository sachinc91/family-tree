import { expect, type Page } from "@playwright/test";
import { named, TREE } from "./test-data.ts";

/**
 * Open the tree centered on one person. Until UOW-16 (own record) and UOW-13 (search),
 * the tree is reached at /tree/<id>; "centered on X" in the ACs is that page.
 */
export async function openTreeOn(page: Page, id: string) {
  await page.goto(`/tree/${id}`);
  await expect(page.getByRole("region", { name: TREE.canvas })).toBeVisible();
}

/** One person's node (6.2), found by their full name. */
export function treeNode(page: Page, fullName: string) {
  return page.getByRole("group", { name: named(fullName) });
}

/** Every node on the canvas. */
export function allNodes(page: Page) {
  return page.getByTestId("tree-node");
}

/** A drawn relationship line, by its accessible name. */
export function treeLine(page: Page, name: string) {
  return page.getByLabel(named(name));
}

/** The spouse line between two people, whichever way round the pair is named. */
export function spouseLineBetween(page: Page, a: string, b: string) {
  return treeLine(page, TREE.spouseLine(a, b)).or(treeLine(page, TREE.spouseLine(b, a)));
}

/** 6.3.9: switch the tree to "Surname Family", "Extended Family" or "Relationship". */
export async function chooseView(page: Page, name: "Surname Family" | "Extended Family" | "Relationship") {
  const option = page.getByRole("radiogroup", { name: "Tree view" }).getByRole("radio", { name, exact: true });
  await option.click();
  await expect(option).toHaveAttribute("aria-checked", "true");
}

/** The short line on a card: a relation ("Brother-in-law"), "Married in" or "née …" (6.3.9). */
export function nodeTag(page: Page, fullName: string) {
  return treeNode(page, fullName).getByTestId("node-tag");
}
