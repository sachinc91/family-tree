// The relation engine (Vision Doc 6.8): run with `corepack pnpm run test:unit`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { englishSentence, marathiSentence, relationBetween, type KinLink, type KinPerson } from "../src/kinship.ts";

// Gopal -> Ramdas; Ramdas + Kamal (her father Dattu, her brother Suresh, his son Amit) ->
//   Sachin (1980), Asha (1983), Neha (1986, father Ramdas, mother Sunita).
// Asha + Vijay (his father Mohan, brother Ajay) -> Rohan; Rohan + Pooja (her father Bala).
// Sachin + Priya (her sister Meena, Meena's husband Raj); Sachin + Priya -> Om (1990), Om + Tara -> Dev.
// Ganesh is Ramdas's brother; his son Kunal is married to Neha (married cousins).
const people: KinPerson[] = [];
const links: KinLink[] = [];
const add = (id: string, gender: "MALE" | "FEMALE", year: number | null = null) =>
  people.push({ id, gender, birthDate: year === null ? null : { year, month: null, day: null } });
const child = (id: string, father?: string, mother?: string) => {
  if (father) links.push({ kind: "parent", role: "father", parentId: father, childId: id });
  if (mother) links.push({ kind: "parent", role: "mother", parentId: mother, childId: id });
};
const marry = (a: string, b: string, status = "CURRENT") => links.push({ kind: "spouse", a, b, status });

for (const [id, g, y] of [
  ["gopal", "MALE"], ["ramdas", "MALE"], ["ganesh", "MALE"], ["kunal", "MALE"], ["kamal", "FEMALE"], ["dattu", "MALE"],
  ["suresh", "MALE"], ["amit", "MALE"], ["sunita", "FEMALE"], ["sachin", "MALE", 1980], ["asha", "FEMALE", 1983],
  ["neha", "FEMALE", 1986], ["vijay", "MALE"], ["mohan", "MALE"], ["ajay", "MALE"], ["rohan", "MALE"], ["pooja", "FEMALE"],
  ["bala", "MALE"], ["priya", "FEMALE"], ["meena", "FEMALE"], ["raj", "MALE"], ["om", "MALE", 1990], ["tara", "FEMALE"],
  ["dev", "MALE"], ["prakash", "MALE"], ["stranger", "MALE"],
] as const) add(id, g, (y as number | undefined) ?? null);
child("ramdas", "gopal"); child("ganesh", "gopal"); child("kunal", "ganesh");
child("kamal", "dattu"); child("suresh", "dattu"); child("amit", "suresh");
marry("ramdas", "kamal"); marry("ramdas", "sunita", "DIVORCED");
child("sachin", "ramdas", "kamal"); child("asha", "ramdas", "kamal"); child("neha", "ramdas", "sunita");
child("vijay", "mohan"); child("ajay", "mohan"); marry("asha", "vijay"); child("rohan", "vijay", "asha");
child("pooja", "bala"); marry("rohan", "pooja");
child("priya", "prakash"); child("meena", "prakash"); marry("meena", "raj"); marry("sachin", "priya");
child("om", "sachin", "priya"); marry("om", "tara"); child("dev", "om", "tara");
marry("kunal", "neha");

const rel = (from: string, to: string) => relationBetween(people, links, from, to);
const name = (from: string, to: string) => {
  const r = rel(from, to)!;
  return [r.main.name.en, r.main.name.mr];
};

test("the owner's example: Ramdas is Sachin's father, Sachin is Ramdas's son", () => {
  assert.deepEqual(name("sachin", "ramdas"), ["Father", "वडील"]);
  assert.deepEqual(name("ramdas", "sachin"), ["Son", "मुलगा"]);
  assert.equal(englishSentence("Ramdas", "Sachin", rel("sachin", "ramdas")!.main.name), "Ramdas is Sachin's father.");
  assert.equal(marathiSentence("रामदास", "सचिन", rel("sachin", "ramdas")!.main.name, false), "रामदास हे सचिनचे वडील आहेत.");
  assert.equal(marathiSentence("सचिन", "रामदास", rel("ramdas", "sachin")!.main.name, false), "सचिन हा रामदासचा मुलगा आहे.");
  assert.equal(marathiSentence("कमल", "सचिन", rel("sachin", "kamal")!.main.name, false), "कमल ह्या सचिनच्या आई आहेत.");
});

test("brothers and sisters: older, younger and half", () => {
  assert.deepEqual(name("sachin", "asha"), ["Younger sister", "धाकटी बहीण"]);
  assert.deepEqual(name("asha", "sachin"), ["Elder brother", "मोठा भाऊ"]);
  assert.deepEqual(name("sachin", "neha"), ["Half-sister", "सावत्र बहीण"]);
});

test("grandparents, uncles, aunts, cousins, nephews", () => {
  assert.deepEqual(name("sachin", "gopal"), ["Grandfather", "आजोबा"]);
  assert.deepEqual(name("sachin", "dattu"), ["Grandfather", "आजोबा"]);
  assert.deepEqual(name("sachin", "ganesh"), ["Uncle (father's brother)", "काका"]);
  assert.deepEqual(name("sachin", "suresh"), ["Uncle (mother's brother)", "मामा"]);
  assert.deepEqual(name("sachin", "amit"), ["Cousin (mother's brother's son)", "मामेभाऊ"]);
  assert.deepEqual(name("sachin", "rohan"), ["Nephew (sister's son)", "भाचा"]);
  assert.deepEqual(name("rohan", "sachin"), ["Uncle (mother's brother)", "मामा"]);
  assert.deepEqual(name("sachin", "dev"), ["Grandson", "नातू"]);
  assert.deepEqual(name("dev", "ramdas"), ["Great-grandfather", "पणजोबा"]);
});

test("through marriage, named from each side", () => {
  assert.deepEqual(name("sachin", "vijay"), ["Brother-in-law (sister's husband)", "मेहुणे"]);
  assert.deepEqual(name("vijay", "sachin"), ["Brother-in-law (wife's brother)", "मेहुणा"]);
  assert.deepEqual(name("asha", "ajay"), ["Brother-in-law (husband's brother)", "दीर"]);
  assert.deepEqual(name("vijay", "ramdas"), ["Father-in-law", "सासरे"]);
  assert.deepEqual(name("ramdas", "vijay"), ["Son-in-law", "जावई"]);
  assert.deepEqual(name("sachin", "tara"), ["Daughter-in-law", "सून"]);
  assert.deepEqual(name("sachin", "raj"), ["Brother-in-law (wife's sister's husband)", "साडू"]);
  assert.deepEqual(name("vijay", "bala"), ["Co-father-in-law (son's father-in-law)", "व्याही"]);
  assert.deepEqual(name("sachin", "sunita"), ["Stepmother", "सावत्र आई"]);
  assert.deepEqual(name("ramdas", "sunita"), ["Former wife", "पूर्वीची पत्नी"]);
});

test("a chain with no word of its own is spelled out", () => {
  const r = rel("sachin", "pooja")!.main;
  assert.equal(r.described, true);
  assert.equal(r.name.en, "Sister's son's wife");
  assert.equal(r.name.mr, "बहिणीच्या मुलाची पत्नी");
  assert.equal(marathiSentence("पूजा", "सचिन", r.name, true), "पूजा ही सचिनच्या बहिणीच्या मुलाची पत्नी आहे.");
  assert.equal(englishSentence("Pooja", "Sachin", r.name), "Pooja is Sachin's sister's son's wife.");
});

test("married cousins show both relations; strangers and the same person show none", () => {
  const r = rel("kunal", "neha")!;
  assert.equal(r.main.name.en, "Wife");
  assert.equal(r.also?.name.en, "Cousin (father's brother's daughter)");
  assert.equal(r.also?.name.mr, "चुलत बहीण");
  assert.equal(rel("sachin", "stranger"), null);
  assert.equal(rel("sachin", "sachin"), null);
});

test("words that depend on who is asking: पुतण्या or भाचा", () => {
  // Ajay is Vijay's brother; give him a son, Yash, and a wife, Sonal.
  add("sonal", "FEMALE"); add("yash", "MALE");
  marry("ajay", "sonal"); child("yash", "ajay", "sonal");
  assert.deepEqual(name("vijay", "yash"), ["Nephew (brother's son)", "पुतण्या"]); // a man's brother's son
  assert.deepEqual(name("asha", "yash"), ["Nephew (husband's brother's son)", "पुतण्या"]); // काकू's nephew
  assert.deepEqual(name("asha", "rohan"), ["Son", "मुलगा"]);
  // A woman's brother's son is her भाचा: Sachin's son Om, from his sisters.
  assert.deepEqual(name("asha", "om"), ["Nephew (brother's son)", "भाचा"]);
  assert.deepEqual(name("ramdas", "om"), ["Grandson", "नातू"]);
  // A man's wife's brother's son, and a woman's husband's sister's son.
  assert.deepEqual(name("vijay", "om"), ["Nephew (wife's brother's son)", "भाचा"]);
  assert.deepEqual(name("priya", "rohan"), ["Nephew (husband's sister's son)", "भाचा"]);
  // A brother's wife: वहिनी for an elder brother, भावजय for a younger one.
  assert.deepEqual(name("asha", "priya"), ["Sister-in-law (brother's wife)", "वहिनी"]);
  add("anil", "MALE", 1990); add("rekha", "FEMALE");
  child("anil", "ramdas", "kamal"); marry("anil", "rekha");
  assert.deepEqual(name("sachin", "rekha"), ["Sister-in-law (brother's wife)", "भावजय"]);
});
