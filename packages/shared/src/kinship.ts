// How two people are related (Vision Doc 6.8), worked out from the stored father, mother and
// spouse links only, and named in English and Marathi. Nothing here is stored.
import type { PartialDate } from "./person.ts";

export type KinPerson = { id: string; gender: "MALE" | "FEMALE" | string; birthDate: PartialDate | null };
export type KinLink =
  | { kind: "parent"; role: "father" | "mother"; parentId: string; childId: string }
  | { kind: "spouse"; a: string; b: string; status?: string };

/**
 * One step along the chain, named from the person before it: F father, M mother, S son,
 * D daughter, H husband, W wife, B brother, Z sister.
 */
export type KinCode = "F" | "M" | "S" | "D" | "H" | "W" | "B" | "Z";
export type KinStep = {
  code: KinCode;
  /** Who this step reaches. */
  id: string;
  /** B and Z only: older or younger than the person before, when birth dates tell. */
  age?: "elder" | "younger";
  /** B and Z only: only one parent is shared, and the other two are both known and different. */
  half?: boolean;
  /** H and W only: the marriage ended. */
  status?: string;
};

/** Marathi agreement of a relation word: masculine, feminine, or the respectful plural of each. */
export type MarathiForm = "m" | "f" | "hm" | "hf";
export type RelationName = { en: string; mr: string; form: MarathiForm };

export type Relation = {
  steps: KinStep[];
  /** What the second person is to the first, e.g. "Father" / "वडील". */
  name: RelationName;
  /** True when no single word exists and the name spells out the chain. */
  described: boolean;
};

const words = (en: string, mr: string, form: MarathiForm): RelationName => ({ en, mr, form });

/** Relations with a word of their own, keyed by the chain of codes from the first person. */
const NAMED: Record<string, RelationName> = {
  F: words("Father", "वडील", "hm"),
  M: words("Mother", "आई", "hf"),
  S: words("Son", "मुलगा", "m"),
  D: words("Daughter", "मुलगी", "f"),
  H: words("Husband", "पती", "hm"),
  W: words("Wife", "पत्नी", "f"),
  B: words("Brother", "भाऊ", "m"),
  Z: words("Sister", "बहीण", "f"),
  // Grandparents and grandchildren (more greats are added below).
  FF: words("Grandfather", "आजोबा", "hm"),
  MF: words("Grandfather", "आजोबा", "hm"),
  FM: words("Grandmother", "आजी", "hf"),
  MM: words("Grandmother", "आजी", "hf"),
  SS: words("Grandson", "नातू", "m"),
  DS: words("Grandson", "नातू", "m"),
  SD: words("Granddaughter", "नात", "f"),
  DD: words("Granddaughter", "नात", "f"),
  // Uncles and aunts: Marathi tells the father's side from the mother's.
  FB: words("Uncle (father's brother)", "काका", "hm"),
  MB: words("Uncle (mother's brother)", "मामा", "hm"),
  FZ: words("Aunt (father's sister)", "आत्या", "hf"),
  MZ: words("Aunt (mother's sister)", "मावशी", "hf"),
  FBW: words("Aunt (father's brother's wife)", "काकू", "hf"),
  MBW: words("Aunt (mother's brother's wife)", "मामी", "hf"),
  // Cousins.
  FBS: words("Cousin (father's brother's son)", "चुलत भाऊ", "m"),
  FBD: words("Cousin (father's brother's daughter)", "चुलत बहीण", "f"),
  MBS: words("Cousin (mother's brother's son)", "मामेभाऊ", "m"),
  MBD: words("Cousin (mother's brother's daughter)", "मामेबहीण", "f"),
  FZS: words("Cousin (father's sister's son)", "आत्येभाऊ", "m"),
  FZD: words("Cousin (father's sister's daughter)", "आत्येबहीण", "f"),
  MZS: words("Cousin (mother's sister's son)", "मावसभाऊ", "m"),
  MZD: words("Cousin (mother's sister's daughter)", "मावसबहीण", "f"),
  // Nephews and nieces.
  BS: words("Nephew (brother's son)", "पुतण्या", "m"),
  BD: words("Niece (brother's daughter)", "पुतणी", "f"),
  ZS: words("Nephew (sister's son)", "भाचा", "m"),
  ZD: words("Niece (sister's daughter)", "भाची", "f"),
  // A spouse's brother's or sister's children. A woman's husband's brother's child is her
  // पुतण्या, as her husband's is; every other in-law's child is a भाचा.
  HBS: words("Nephew (husband's brother's son)", "पुतण्या", "m"),
  HBD: words("Niece (husband's brother's daughter)", "पुतणी", "f"),
  HZS: words("Nephew (husband's sister's son)", "भाचा", "m"),
  HZD: words("Niece (husband's sister's daughter)", "भाची", "f"),
  WBS: words("Nephew (wife's brother's son)", "भाचा", "m"),
  WBD: words("Niece (wife's brother's daughter)", "भाची", "f"),
  WZS: words("Nephew (wife's sister's son)", "भाचा", "m"),
  WZD: words("Niece (wife's sister's daughter)", "भाची", "f"),
  // Through marriage.
  SW: words("Daughter-in-law", "सून", "f"),
  DH: words("Son-in-law", "जावई", "m"),
  HF: words("Father-in-law", "सासरे", "hm"),
  WF: words("Father-in-law", "सासरे", "hm"),
  HM: words("Mother-in-law", "सासू", "hf"),
  WM: words("Mother-in-law", "सासू", "hf"),
  BW: words("Sister-in-law (brother's wife)", "वहिनी", "hf"),
  ZH: words("Brother-in-law (sister's husband)", "मेहुणे", "hm"),
  WB: words("Brother-in-law (wife's brother)", "मेहुणा", "m"),
  WZ: words("Sister-in-law (wife's sister)", "मेहुणी", "f"),
  HB: words("Brother-in-law (husband's brother)", "दीर", "m"),
  HZ: words("Sister-in-law (husband's sister)", "नणंद", "f"),
  HBW: words("Sister-in-law (husband's brother's wife)", "जाऊ", "f"),
  WZH: words("Brother-in-law (wife's sister's husband)", "साडू", "m"),
  SWF: words("Co-father-in-law (son's father-in-law)", "व्याही", "hm"),
  DHF: words("Co-father-in-law (daughter's father-in-law)", "व्याही", "hm"),
  SWM: words("Co-mother-in-law (son's mother-in-law)", "विहीण", "hf"),
  DHM: words("Co-mother-in-law (daughter's mother-in-law)", "विहीण", "hf"),
  // A parent's husband or wife who is not one's own parent, and a spouse's own child.
  FW: words("Stepmother", "सावत्र आई", "hf"),
  MH: words("Stepfather", "सावत्र वडील", "hm"),
  HS: words("Stepson", "सावत्र मुलगा", "m"),
  WS: words("Stepson", "सावत्र मुलगा", "m"),
  HD: words("Stepdaughter", "सावत्र मुलगी", "f"),
  WD: words("Stepdaughter", "सावत्र मुलगी", "f"),
};

/** How each step is written inside a longer chain: English, Marathi alone, Marathi before "च्या". */
const STEP_WORDS: Record<KinCode, { en: string; mr: RelationName; oblique: string }> = {
  F: { en: "father", mr: NAMED.F!, oblique: "वडिलां" },
  M: { en: "mother", mr: NAMED.M!, oblique: "आई" },
  S: { en: "son", mr: NAMED.S!, oblique: "मुला" },
  D: { en: "daughter", mr: NAMED.D!, oblique: "मुली" },
  H: { en: "husband", mr: NAMED.H!, oblique: "पतीं" },
  W: { en: "wife", mr: NAMED.W!, oblique: "पत्नी" },
  B: { en: "brother", mr: NAMED.B!, oblique: "भावा" },
  Z: { en: "sister", mr: NAMED.Z!, oblique: "बहिणी" },
};

/** The Marathi "of" that agrees with the word after it: चा, ची, चे, or च्या. */
export const MARATHI_OF: Record<MarathiForm, string> = { m: "चा", f: "ची", hm: "चे", hf: "च्या" };
/** The Marathi "this person is" for each form: subject word and verb. */
export const MARATHI_IS: Record<MarathiForm, [string, string]> = { m: ["हा", "आहे"], f: ["ही", "आहे"], hm: ["हे", "आहेत"], hf: ["ह्या", "आहेत"] };

/** Who is whose parent, child and spouse. */
class Graph {
  readonly people: Map<string, KinPerson>;
  readonly father = new Map<string, string>();
  readonly mother = new Map<string, string>();
  readonly children = new Map<string, string[]>();
  readonly spouses = new Map<string, { id: string; status?: string }[]>();

  constructor(people: KinPerson[], links: KinLink[]) {
    this.people = new Map(people.map((p) => [p.id, p]));
    for (const l of links) {
      if (l.kind === "parent") {
        if (!this.people.has(l.parentId) || !this.people.has(l.childId)) continue;
        (l.role === "father" ? this.father : this.mother).set(l.childId, l.parentId);
        this.children.set(l.parentId, [...(this.children.get(l.parentId) ?? []), l.childId]);
      } else {
        if (!this.people.has(l.a) || !this.people.has(l.b)) continue;
        this.spouses.set(l.a, [...(this.spouses.get(l.a) ?? []), { id: l.b, status: l.status }]);
        this.spouses.set(l.b, [...(this.spouses.get(l.b) ?? []), { id: l.a, status: l.status }]);
      }
    }
  }

  male(id: string) {
    return this.people.get(id)?.gender === "MALE";
  }
  parentsOf(id: string) {
    return [this.father.get(id), this.mother.get(id)].filter((p): p is string => p !== undefined);
  }

  /** Every step out of one person, each with how much it costs. A marriage costs a little more, so blood wins a tie. */
  stepsFrom(id: string, blood: boolean): { step: KinStep; cost: number }[] {
    const out: { step: KinStep; cost: number }[] = [];
    for (const p of this.parentsOf(id)) out.push({ step: { code: this.father.get(id) === p ? "F" : "M", id: p }, cost: 1 });
    // Brothers and sisters are one step, not "up to a parent and down again".
    const siblings = new Set(this.parentsOf(id).flatMap((p) => this.children.get(p) ?? []));
    siblings.delete(id);
    for (const s of siblings) out.push({ step: this.siblingStep(id, s), cost: 1.5 });
    for (const c of this.children.get(id) ?? []) out.push({ step: { code: this.male(c) ? "S" : "D", id: c }, cost: 1 });
    if (!blood) {
      for (const s of this.spouses.get(id) ?? []) out.push({ step: { code: this.male(s.id) ? "H" : "W", id: s.id, status: s.status }, cost: 1.01 });
    }
    return out;
  }

  siblingStep(from: string, to: string): KinStep {
    const step: KinStep = { code: this.male(to) ? "B" : "Z", id: to };
    const ages = compareAge(this.people.get(to)?.birthDate ?? null, this.people.get(from)?.birthDate ?? null);
    if (ages !== 0) step.age = ages < 0 ? "elder" : "younger";
    const differ = (a: string | undefined, b: string | undefined) => a !== undefined && b !== undefined && a !== b;
    if (differ(this.father.get(from), this.father.get(to)) || differ(this.mother.get(from), this.mother.get(to))) step.half = true;
    return step;
  }
}

/** Negative when a is older than b; 0 when the dates are unknown or can't be told apart. */
function compareAge(a: PartialDate | null, b: PartialDate | null): number {
  if (!a || !b) return 0;
  if (a.year !== b.year) return a.year - b.year;
  if (a.month === null || b.month === null || a.day === null || b.day === null) return 0;
  return a.month !== b.month ? a.month - b.month : a.day - b.day;
}

/** The cheapest chain from one person to the other, or null when they aren't connected. */
function shortestChain(graph: Graph, from: string, to: string, blood: boolean): KinStep[] | null {
  const best = new Map<string, number>([[from, 0]]);
  const back = new Map<string, { prev: string; step: KinStep }>();
  const queue: { id: string; cost: number }[] = [{ id: from, cost: 0 }];
  const done = new Set<string>();
  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const { id, cost } = queue.shift()!;
    if (done.has(id)) continue;
    done.add(id);
    if (id === to) break;
    for (const { step, cost: c } of graph.stepsFrom(id, blood)) {
      const next = cost + c;
      if (next < (best.get(step.id) ?? Infinity)) {
        best.set(step.id, next);
        back.set(step.id, { prev: id, step });
        queue.push({ id: step.id, cost: next });
      }
    }
  }
  if (!back.has(to)) return null;
  const steps: KinStep[] = [];
  for (let at = to; at !== from; at = back.get(at)!.prev) steps.unshift(back.get(at)!.step);
  return steps;
}

/** The word for a chain, or the chain spelled out when there is none. */
/**
 * In Marathi some words depend on who is asking: a man's brother's son is his पुतण्या, but a
 * woman's brother's son is her भाचा. "askerMale" is the gender of the person the chain starts from.
 */
const WOMAN_ASKING: Record<string, RelationName> = {
  BS: words("Nephew (brother's son)", "भाचा", "m"),
  BD: words("Niece (brother's daughter)", "भाची", "f"),
};

export function nameOf(steps: KinStep[], askerMale = true): { name: RelationName; described: boolean } {
  const key = steps.map((s) => s.code).join("");
  if (!askerMale && WOMAN_ASKING[key]) return { name: WOMAN_ASKING[key], described: false };
  // A brother's wife: वहिनी when he is older, भावजय when he is younger.
  if (key === "BW" && steps[0]!.age === "younger") return { name: words("Sister-in-law (brother's wife)", "भावजय", "f"), described: false };
  const only = steps.length === 1 ? steps[0]! : undefined;
  // A brother or sister: older or younger, and half when only one parent is shared.
  if (only && (only.code === "B" || only.code === "Z")) {
    const male = only.code === "B";
    if (only.half) return { name: words(male ? "Half-brother" : "Half-sister", male ? "सावत्र भाऊ" : "सावत्र बहीण", male ? "m" : "f"), described: false };
    if (only.age === "elder") return { name: words(male ? "Elder brother" : "Elder sister", male ? "मोठा भाऊ" : "मोठी बहीण", male ? "m" : "f"), described: false };
    if (only.age === "younger") return { name: words(male ? "Younger brother" : "Younger sister", male ? "धाकटा भाऊ" : "धाकटी बहीण", male ? "m" : "f"), described: false };
  }
  // A husband or wife whose marriage ended.
  if (only && (only.code === "H" || only.code === "W") && only.status && only.status !== "CURRENT") {
    const male = only.code === "H";
    const late = only.status === "WIDOWED";
    return {
      name: words(`${late ? "Late" : "Former"} ${male ? "husband" : "wife"}`, `${late ? "दिवंगत" : "पूर्वीचे"} ${male ? "पती" : "पत्नी"}`.replace("पूर्वीचे पत्नी", "पूर्वीची पत्नी"), male ? "hm" : "f"),
      described: false,
    };
  }
  const named = NAMED[key];
  if (named) return { name: named, described: false };
  // Three or more generations straight up or down.
  if (/^[FM]{3,}$/.test(key) || /^[SD]{3,}$/.test(key)) {
    const up = /^[FM]/.test(key);
    const male = ["F", "S"].includes(key.at(-1)!);
    const greats = "Great-".repeat(key.length - 2);
    const en = up ? `${greats}grand${male ? "father" : "mother"}` : `${greats}grand${male ? "son" : "daughter"}`;
    if (key.length === 3) {
      const mr = up ? (male ? "पणजोबा" : "पणजी") : male ? "पणतू" : "पणती";
      return { name: words(en, mr, up ? (male ? "hm" : "hf") : male ? "m" : "f"), described: false };
    }
  }
  // No word of its own: "father's sister's son's wife" / "वडिलांच्या बहिणीच्या मुलाची पत्नी".
  const last = STEP_WORDS[steps.at(-1)!.code];
  const en = steps.map((s, i) => (i < steps.length - 1 ? `${STEP_WORDS[s.code].en}'s` : STEP_WORDS[s.code].en)).join(" ");
  const before = steps.slice(0, -1).map((s, i) => STEP_WORDS[s.code].oblique + (i < steps.length - 2 ? "च्या" : MARATHI_OF[last.mr.form]));
  return { name: words(en.charAt(0).toUpperCase() + en.slice(1), [...before, last.mr.mr].join(" "), last.mr.form), described: true };
}

/**
 * What "to" is to "from", by the closest chain of links. "also" is a second, different blood
 * relation, e.g. a husband who is also a cousin. Null when they aren't connected.
 */
export function relationBetween(people: KinPerson[], links: KinLink[], from: string, to: string): { main: Relation; also: Relation | null } | null {
  if (from === to) return null;
  const graph = new Graph(people, links);
  const steps = shortestChain(graph, from, to, false);
  if (!steps) return null;
  const askerMale = graph.male(from);
  const main: Relation = { steps, ...nameOf(steps, askerMale) };
  let also: Relation | null = null;
  if (steps.some((s) => s.code === "H" || s.code === "W")) {
    const blood = shortestChain(graph, from, to, true);
    if (blood) also = { steps: blood, ...nameOf(blood, askerMale) };
  }
  return { main, also };
}

/** "Ramdas is Sachin's father." */
export function englishSentence(person: string, of: string, name: RelationName): string {
  const word = name.en.charAt(0).toLowerCase() + name.en.slice(1);
  return `${person} is ${of}'s ${word}.`;
}

/** "रामदास हे सचिनचे वडील आहेत." A described chain starts with "च्या" after the first name. */
export function marathiSentence(person: string, of: string, name: RelationName, described: boolean): string {
  const [subject, verb] = MARATHI_IS[name.form];
  return `${person} ${subject} ${of}${described ? "च्या" : MARATHI_OF[name.form]} ${name.mr} ${verb}.`;
}
