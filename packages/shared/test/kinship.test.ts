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
  assert.deepEqual(name("sachin", "neha"), ["Half-sister", "एक पालक समान असलेली बहीण"]);
});

test("grandparents, uncles, aunts, cousins, nephews", () => {
  assert.deepEqual(name("sachin", "gopal"), ["Paternal grandfather", "आजोबा"]);
  assert.deepEqual(name("sachin", "dattu"), ["Maternal grandfather", "नाना"]);
  assert.equal(rel("sachin", "dattu")!.main.name.alt, "आजोबा");
  assert.deepEqual(name("sachin", "ganesh"), ["Uncle (father's brother)", "काका"]);
  assert.deepEqual(name("sachin", "suresh"), ["Uncle (mother's brother)", "मामा"]);
  assert.deepEqual(name("sachin", "amit"), ["Cousin (mother's brother's son)", "मामे भाऊ"]);
  assert.deepEqual(name("sachin", "rohan"), ["Nephew (sister's son)", "भाचा"]);
  // Sachin (1980) is older than Rohan's mother Asha (1983).
  assert.deepEqual(name("rohan", "sachin"), ["Uncle (mother's elder brother)", "मोठे मामा"]);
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
  assert.deepEqual(name("ramdas", "sunita"), ["Former wife", "पूर्वीची बायको"]);
});

test("a chain with no word of its own is spelled out", () => {
  const r = rel("sachin", "pooja")!.main;
  assert.equal(r.described, true);
  assert.equal(r.name.en, "Sister's son's wife");
  assert.equal(r.name.mr, "बहिणीच्या मुलाची बायको");
  assert.equal(marathiSentence("पूजा", "सचिन", r.name, true), "पूजा ही सचिनच्या बहिणीच्या मुलाची बायको आहे.");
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

test("the owner's reference list: nephews and in-laws", () => {
  // Ajay is Vijay's brother; give him a son, Yash, and a wife, Sonal.
  add("sonal", "FEMALE"); add("yash", "MALE");
  marry("ajay", "sonal"); child("yash", "ajay", "sonal");
  assert.deepEqual(name("vijay", "yash"), ["Nephew (brother's son)", "पुतण्या"]); // काका – पुतण्या
  assert.deepEqual(name("asha", "yash"), ["Nephew (husband's brother's son)", "पुतण्या"]); // काकू – पुतण्या
  // आत्या – पुतण्या: a woman's brother's son is her पुतण्या too.
  assert.deepEqual(name("asha", "om"), ["Nephew (brother's son)", "पुतण्या"]);
  assert.deepEqual(name("ramdas", "om"), ["Grandson", "नातू"]);
  // A spouse's nephew takes the spouse's word.
  assert.deepEqual(name("vijay", "om"), ["Nephew (wife's brother's son)", "पुतण्या"]);
  assert.deepEqual(name("priya", "rohan"), ["Nephew (husband's sister's son)", "भाचा"]);
  // A brother's wife: वहिनी for an elder brother, भावजय for a younger one.
  assert.deepEqual(name("asha", "priya"), ["Sister-in-law (elder brother's wife)", "वहिनी"]);
  add("anil", "MALE", 1990); add("rekha", "FEMALE");
  child("anil", "ramdas", "kamal"); marry("anil", "rekha");
  assert.deepEqual(name("sachin", "rekha"), ["Sister-in-law (younger brother's wife)", "भावजय"]);
  assert.deepEqual(name("vijay", "sachin"), ["Brother-in-law (wife's brother)", "मेहुणा"]);
  assert.deepEqual(name("priya", "vijay"), ["Brother-in-law (husband's sister's husband)", "नंदोई"]);
  assert.deepEqual(name("asha", "vijay"), ["Husband", "नवरा"]);
  assert.equal(rel("asha", "vijay")!.main.name.alt, "पती");
  assert.equal(rel("sachin", "asha")!.main.name.mr, "धाकटी बहीण");
  assert.equal(rel("asha", "sachin")!.main.name.alt, "दादा");
});

test("elder and younger uncles, great-uncles, the father's sister's husband, and four generations", () => {
  add("hari", "MALE", 1950); add("ramesh", "MALE", 1945); add("girish", "MALE"); add("kisan", "MALE");
  add("bhau", "MALE"); add("tai", "FEMALE", 1952); add("mahesh", "MALE"); add("ishaan", "MALE");
  child("hari", "bhau"); child("ramesh", "bhau"); child("tai", "bhau");
  child("girish", "hari"); child("mahesh", "girish"); child("ishaan", "mahesh");
  marry("tai", "kisan");
  // Ramesh (1945) is older than his brother Hari (1950); Tai is their sister.
  assert.deepEqual(name("girish", "ramesh"), ["Uncle (father's elder brother)", "थोरले काका"]);
  assert.deepEqual(name("girish", "kisan"), ["Uncle (father's sister's husband)", "आत्याचे पती"]);
  assert.equal(marathiSentence("किसन", "गिरीश", rel("girish", "kisan")!.main.name, false), "किसन हे गिरीशच्या आत्याचे पती आहेत.");
  assert.deepEqual(name("mahesh", "ramesh"), ["Great-uncle (grandfather's brother)", "आजोबांचे भाऊ"]);
  assert.deepEqual(name("ishaan", "bhau"), ["Great-great-grandfather", "खापरपणजोबा"]);
  assert.deepEqual(name("bhau", "ishaan"), ["Great-great-grandson", "खापरपणतू"]);
  assert.deepEqual(name("mahesh", "bhau"), ["Great-grandfather", "पणजोबा"]);
});

test("half and step brothers and sisters", () => {
  const half = rel("sachin", "neha")!.main.name;
  assert.equal(half.mr, "एक पालक समान असलेली बहीण");
  assert.equal(half.alt, "सावत्र बहीण");
  // Sunita's son from another marriage shares no parent with Sachin.
  add("vikas", "MALE"); add("sunitas-first", "MALE");
  child("vikas", "sunitas-first", "sunita");
  assert.deepEqual(name("neha", "vikas"), ["Half-brother", "एक पालक समान असलेला भाऊ"]);
  assert.deepEqual(name("sachin", "sunita"), ["Stepmother", "सावत्र आई"]);
});

test("the father's cousin and the cousin's children: चुलत काका and चुलत पुतण्या", () => {
  // As in the owner's family: Dagdu -> Ganpat -> Ramdas -> Sachin, and Dagdu -> Shripati -> Vinayak.
  for (const id of ["dagdu", "ganpat", "shripati", "r2", "s2", "vinayak", "v-son", "r2-daughter", "vinayak-wife"]) add(id, id.includes("daughter") || id.includes("wife") ? "FEMALE" : "MALE");
  child("ganpat", "dagdu"); child("shripati", "dagdu"); child("r2", "ganpat"); child("vinayak", "shripati");
  child("s2", "r2"); child("v-son", "vinayak"); child("r2-daughter", "r2"); marry("vinayak", "vinayak-wife");
  assert.deepEqual(name("vinayak", "s2"), ["Nephew (cousin's son)", "चुलत पुतण्या"]);
  assert.equal(rel("vinayak", "s2")!.main.name.alt, "पुतण्या");
  assert.deepEqual(name("s2", "vinayak"), ["Uncle (father's cousin)", "चुलत काका"]);
  assert.deepEqual(name("s2", "vinayak-wife"), ["Aunt (father's cousin's wife)", "चुलत काकू"]);
  assert.deepEqual(name("vinayak", "r2-daughter"), ["Niece (cousin's daughter)", "चुलत पुतणी"]);
  assert.deepEqual(name("s2", "v-son"), ["Second cousin (father's cousin's son)", "चुलत भाऊ"]);
  assert.equal(marathiSentence("सचिन", "विनायक", rel("vinayak", "s2")!.main.name, false), "सचिन हा विनायकचा चुलत पुतण्या आहे.");
});
