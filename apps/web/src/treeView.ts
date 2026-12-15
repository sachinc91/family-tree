// Which people the tree shows (6.3), worked out from what each expanded node fetched.
import type { Around, TreeLink, TreePerson } from "./api.ts";

/**
 * 6.3.1, 6.3.2, 6.3.4: the center and everyone an expanded node shows are on screen. An
 * expanded node counts only while it is itself on screen, so collapsing a node hides the
 * people it showed, including anyone expanded further out from it, except people another
 * expanded node still shows. The center is never hidden.
 *
 * Each person is drawn once (6.3.3): people are merged by id, and a relationship is one line.
 */
export function visibleTree(centerId: string, expanded: ReadonlySet<string>, arounds: ReadonlyMap<string, Around>) {
  const people = new Map<string, TreePerson>();
  const shown = new Set<string>([centerId]);
  // The center is always fetched and never hidden (6.3.4), even when it is collapsed.
  const center = arounds.get(centerId)?.people.find((p) => p.id === centerId);
  if (center) people.set(centerId, center);
  const working = new Set<string>(); // expanded nodes whose people are on screen
  let grew = true;
  while (grew) {
    grew = false;
    for (const id of expanded) {
      if (working.has(id) || !shown.has(id)) continue;
      const around = arounds.get(id);
      if (!around) continue;
      working.add(id);
      for (const p of around.people) {
        people.set(p.id, p);
        if (!shown.has(p.id)) shown.add(p.id);
      }
      grew = true;
    }
  }

  // 6.3.6: the center keeps their husband or wife beside them even when collapsed.
  const centerAround = arounds.get(centerId);
  const beside = new Set([centerId]);
  for (const one of beside) {
    for (const l of centerAround?.links ?? []) {
      if (l.kind !== "spouse" || (l.a !== one && l.b !== one)) continue;
      const spouse = centerAround!.people.find((p) => p.id === (l.a === one ? l.b : l.a));
      if (spouse) {
        beside.add(spouse.id);
        people.set(spouse.id, spouse);
      }
    }
  }

  const links = new Map<string, TreeLink>();
  for (const id of new Set([centerId, ...working])) {
    for (const l of arounds.get(id)?.links ?? []) {
      const ends = l.kind === "parent" ? [l.parentId, l.childId] : [l.a, l.b];
      if (!ends.every((e) => people.has(e))) continue;
      const key = l.kind === "parent" ? `p:${l.parentId}:${l.childId}` : `s:${l.a}:${l.b}`;
      links.set(key, l);
    }
  }
  return { people: [...people.values()], links: [...links.values()], working };
}

/**
 * What expanding each person would fetch (6.3.1: parents, spouses, siblings and children; 6.3.6),
 * worked out from the whole family, so "Expand all" needs no request per person.
 */
export function aroundEach(family: Around): Map<string, Around> {
  const byId = new Map(family.people.map((p) => [p.id, p]));
  const parents = new Map<string, string[]>();
  const children = new Map<string, string[]>();
  const spouses = new Map<string, string[]>();
  const touching = new Map<string, TreeLink[]>();
  const add = <T>(map: Map<string, T[]>, key: string, value: T) => {
    const list = map.get(key);
    if (list) list.push(value);
    else map.set(key, [value]);
  };
  for (const l of family.links) {
    if (l.kind === "parent") {
      add(parents, l.childId, l.parentId);
      add(children, l.parentId, l.childId);
      add(touching, l.childId, l);
      add(touching, l.parentId, l);
    } else {
      add(spouses, l.a, l.b);
      add(spouses, l.b, l.a);
      add(touching, l.a, l);
      add(touching, l.b, l);
    }
  }
  return new Map(
    family.people.map((p) => {
      const mine = parents.get(p.id) ?? [];
      const ids = new Set([
        p.id,
        ...mine,
        ...mine.flatMap((parent) => children.get(parent) ?? []),
        ...(children.get(p.id) ?? []),
        ...(spouses.get(p.id) ?? []),
      ]);
      // 6.3.6: and the husband or wife of each of them. A Set visits what is added as it goes.
      for (const one of ids) for (const spouse of spouses.get(one) ?? []) ids.add(spouse);
      // visibleTree keeps only lines between people on screen, and draws each once.
      const links = [...ids].flatMap((id) => touching.get(id) ?? []);
      return [p.id, { people: [...ids].map((id) => byId.get(id)!), links }];
    }),
  );
}

type Birth = TreePerson["birthDate"];

/** 6.6.5: oldest first; no date last; dates that can't be told apart are a tie; ties by name. */
export function byAge(a: TreePerson, b: TreePerson): number {
  const x: Birth = a.birthDate;
  const y: Birth = b.birthDate;
  if (x && !y) return -1;
  if (!x && y) return 1;
  if (x && y) {
    if (x.year !== y.year) return x.year - y.year;
    if (x.month !== null && x.day !== null && y.month !== null && y.day !== null) {
      if (x.month !== y.month) return x.month - y.month;
      if (x.day !== y.day) return x.day - y.day;
    }
  }
  return a.fullName.localeCompare(b.fullName);
}

// ---------------------------------------------------------------------------------------------
// The three tree views (6.3.9, owner 2026-12-15). Each is worked out from the whole connected
// family ("/family") and its parent and spouse links only: a last name never decides who belongs.
// ---------------------------------------------------------------------------------------------

export type TreeView = "surname" | "extended" | "relationship";
export const TREE_VIEWS: { id: TreeView; label: string }[] = [
  { id: "surname", label: "Surname Family" },
  { id: "extended", label: "Extended Family" },
  { id: "relationship", label: "Relationship" },
];

/** Who is whose father, mother, child and spouse, from a family's links. */
export class Kin {
  readonly byId: Map<string, TreePerson>;
  readonly father = new Map<string, string>();
  readonly mother = new Map<string, string>();
  readonly children = new Map<string, string[]>();
  readonly spouses = new Map<string, string[]>();

  constructor(family: Around) {
    this.byId = new Map(family.people.map((p) => [p.id, p]));
    const add = (map: Map<string, string[]>, key: string, value: string) => {
      const list = map.get(key);
      if (!list) map.set(key, [value]);
      else if (!list.includes(value)) list.push(value);
    };
    for (const l of family.links) {
      if (!this.byId.has(l.kind === "parent" ? l.parentId : l.a) || !this.byId.has(l.kind === "parent" ? l.childId : l.b)) continue;
      if (l.kind === "parent") {
        (l.role === "father" ? this.father : this.mother).set(l.childId, l.parentId);
        add(this.children, l.parentId, l.childId);
      } else {
        add(this.spouses, l.a, l.b);
        add(this.spouses, l.b, l.a);
      }
    }
  }

  parentsOf(id: string): string[] {
    return [this.father.get(id), this.mother.get(id)].filter((p): p is string => p !== undefined);
  }
  childrenOf(id: string): string[] {
    return this.children.get(id) ?? [];
  }
  spousesOf(id: string): string[] {
    return this.spouses.get(id) ?? [];
  }
  /** Everyone sharing at least one known parent (2.2), without the person themselves. */
  siblingsOf(id: string): string[] {
    return [...new Set(this.parentsOf(id).flatMap((p) => this.childrenOf(p)))].filter((s) => s !== id);
  }

  /** The oldest known ancestor up the father line, or the mother line where no father is known. */
  rootOf(id: string): string {
    const seen = new Set([id]);
    let at = id;
    for (;;) {
      const up = this.father.get(at) ?? this.mother.get(at);
      if (up === undefined || seen.has(up)) return at;
      seen.add(up);
      at = up;
    }
  }

  /** The family's own people: the root and every descendant, through sons and daughters alike. */
  lineOf(id: string): Set<string> {
    const line = new Set([this.rootOf(id)]);
    for (const one of line) for (const child of this.childrenOf(one)) line.add(child);
    return line;
  }
}

/**
 * Surname Family (Option B): the family's own people, everyone they married, and the other
 * parent of each of their children. A married
 * daughter keeps her husband and their children (who are descendants themselves), but the
 * husband's parents, brothers and sisters are not brought in. Same rule at every generation.
 */
export function surnameFamily(kin: Kin, centerId: string): Set<string> {
  const line = kin.lineOf(centerId);
  const shown = new Set(line);
  // The other parent of a descendant belongs here too, even with no marriage recorded.
  for (const id of line) for (const s of [...kin.spousesOf(id), ...kin.parentsOf(id)]) shown.add(s);
  return shown;
}

/**
 * Extended Family: the Surname Family, and for everyone who married in, their parents, brothers
 * and sisters (each with their husband or wife). One step out, never further.
 */
export function extendedFamily(kin: Kin, centerId: string): Set<string> {
  const line = kin.lineOf(centerId);
  const shown = surnameFamily(kin, centerId);
  for (const inLaw of [...shown].filter((id) => !line.has(id))) {
    for (const relative of [...kin.parentsOf(inLaw), ...kin.siblingsOf(inLaw)]) {
      shown.add(relative);
      for (const s of kin.spousesOf(relative)) shown.add(s);
    }
  }
  return shown;
}

/**
 * Relationship view: the people with a name for their relation to the center, as
 * relationLabels gives it. Unrelated branches (a cousin's in-laws, and so on) are left out.
 */
export function relationshipSet(kin: Kin, centerId: string): Set<string> {
  return new Set([centerId, ...relationLabels(kin, centerId).keys()]);
}

/** What each relative is to the center: "Father", "Brother-in-law", "Niece" and so on. */
export function relationLabels(kin: Kin, centerId: string): Map<string, string> {
  const labels = new Map<string, string>();
  const male = (id: string) => kin.byId.get(id)?.gender === "MALE";
  const put = (id: string, label: string) => {
    if (id !== centerId && !labels.has(id)) labels.set(id, label);
  };
  const gendered = (id: string, man: string, woman: string) => put(id, male(id) ? man : woman);

  const father = kin.father.get(centerId);
  const mother = kin.mother.get(centerId);
  if (father) put(father, "Father");
  if (mother) put(mother, "Mother");
  for (const spouse of kin.spousesOf(centerId)) gendered(spouse, "Husband", "Wife");
  const siblings = kin.siblingsOf(centerId);
  for (const s of siblings) gendered(s, "Brother", "Sister");
  const children = kin.childrenOf(centerId);
  for (const c of children) gendered(c, "Son", "Daughter");

  for (const [parent, side] of [[father, "Paternal"], [mother, "Maternal"]] as const) {
    if (!parent) continue;
    for (const gp of kin.parentsOf(parent)) gendered(gp, `${side} Grandfather`, `${side} Grandmother`);
    for (const uncle of kin.siblingsOf(parent)) gendered(uncle, "Uncle", "Aunt");
  }
  for (const s of siblings) {
    for (const spouse of kin.spousesOf(s)) gendered(spouse, "Brother-in-law", "Sister-in-law");
    for (const c of kin.childrenOf(s)) gendered(c, "Nephew", "Niece");
  }
  for (const spouse of kin.spousesOf(centerId)) {
    for (const p of kin.parentsOf(spouse)) gendered(p, "Father-in-law", "Mother-in-law");
    for (const s of kin.siblingsOf(spouse)) gendered(s, "Brother-in-law", "Sister-in-law");
  }
  for (const c of children) {
    for (const spouse of kin.spousesOf(c)) gendered(spouse, "Son-in-law", "Daughter-in-law");
    for (const g of kin.childrenOf(c)) gendered(g, "Grandson", "Granddaughter");
  }
  // A child of the center's spouse from another marriage.
  for (const spouse of kin.spousesOf(centerId)) for (const c of kin.childrenOf(spouse)) gendered(c, "Stepson", "Stepdaughter");
  return labels;
}

/** Who a view shows once everything in it is expanded. */
export function viewSet(view: TreeView, kin: Kin, centerId: string): Set<string> {
  if (view === "extended") return extendedFamily(kin, centerId);
  if (view === "relationship") return relationshipSet(kin, centerId);
  return surnameFamily(kin, centerId);
}

/** Only these people of a family, and only the links between them. */
export function subFamily(family: Around, ids: ReadonlySet<string>): Around {
  return {
    people: family.people.filter((p) => ids.has(p.id)),
    links: family.links.filter((l) => (l.kind === "parent" ? ids.has(l.parentId) && ids.has(l.childId) : ids.has(l.a) && ids.has(l.b))),
  };
}
