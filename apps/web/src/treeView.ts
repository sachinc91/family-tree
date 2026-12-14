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
