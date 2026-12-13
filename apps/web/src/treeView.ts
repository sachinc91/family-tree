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

  const links = new Map<string, TreeLink>();
  for (const id of working) {
    for (const l of arounds.get(id)!.links) {
      const ends = l.kind === "parent" ? [l.parentId, l.childId] : [l.a, l.b];
      if (!ends.every((e) => people.has(e))) continue;
      const key = l.kind === "parent" ? `p:${l.parentId}:${l.childId}` : `s:${l.a}:${l.b}`;
      links.set(key, l);
    }
  }
  return { people: [...people.values()], links: [...links.values()], working };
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
