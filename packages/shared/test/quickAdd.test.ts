// "Add family": how the typed lines become people. Run with `corepack pnpm run test:unit`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ancestorLabel, readAncestorLines } from "../src/quickAdd.ts";

test("one word per line takes the shared surname, nearest generation first", () => {
  assert.deepEqual(readAncestorLines("Ramesh\nDattatray\n", "Chinchwade"), [
    { firstName: "Ramesh", lastName: "Chinchwade" },
    { firstName: "Dattatray", lastName: "Chinchwade" },
  ]);
});

test("blank lines and extra spaces are skipped; commas separate too", () => {
  assert.deepEqual(readAncestorLines("  Ramesh  \n\n Vithoba, Sakharam ", " Chinchwade "), [
    { firstName: "Ramesh", lastName: "Chinchwade" },
    { firstName: "Vithoba", lastName: "Chinchwade" },
    { firstName: "Sakharam", lastName: "Chinchwade" },
  ]);
});

test("a line with more words ends with its own surname", () => {
  assert.deepEqual(readAncestorLines("Vithoba Patil\nSant Tukaram More", "Chinchwade"), [
    { firstName: "Vithoba", lastName: "Patil" },
    { firstName: "Sant Tukaram", lastName: "More" },
  ]);
});

test("nothing typed gives no one", () => {
  assert.deepEqual(readAncestorLines(" \n , ", "Chinchwade"), []);
});

test("labels by generation", () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(ancestorLabel), ["Father", "Grandfather", "Great-grandfather", "2× great-grandfather", "3× great-grandfather"]);
});
