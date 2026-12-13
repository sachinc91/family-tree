import { expect, type Page } from "@playwright/test";
import { TREE } from "./test-data.ts";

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
  return page.getByRole("group", { name: fullName, exact: true });
}

/** Every node on the canvas. */
export function allNodes(page: Page) {
  return page.getByTestId("tree-node");
}

/** A drawn relationship line, by its accessible name. */
export function treeLine(page: Page, name: string) {
  return page.locator(`[aria-label="${name.replace(/"/g, '\\"')}"]`);
}

/** The spouse line between two people, whichever way round the pair is named. */
export function spouseLineBetween(page: Page, a: string, b: string) {
  return treeLine(page, TREE.spouseLine(a, b)).or(treeLine(page, TREE.spouseLine(b, a)));
}
