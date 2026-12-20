// "Add family" (Owner, 2026-12-20): two quick ways to add many people at once, by name only.
//
// Ancestors: a person with no father gets a whole father line at once.
// The names are typed one per line, the father first, then his father, and so on. A line with
// one word is a first name and takes the surname given for everyone; a line with more words
// ends with its own surname (families sometimes changed theirs).

/** The most generations one save may add. */
export const MOST_ANCESTORS = 15;

export type AncestorLine = { firstName: string; lastName: string };

/** The typed lines as people, nearest generation first. Blank lines are skipped; commas also separate. */
export function readAncestorLines(text: string, surname: string): AncestorLine[] {
  return text
    .split(/[\n,]/)
    .map((line) => line.trim().split(/\s+/).filter(Boolean))
    .filter((words) => words.length > 0)
    .map((words) =>
      words.length === 1 ? { firstName: words[0]!, lastName: surname.trim() } : { firstName: words.slice(0, -1).join(" "), lastName: words.at(-1)! },
    );
}

/** What the nth ancestor (0 = father) is to the person: Father, Grandfather, Great-grandfather, 2× great-grandfather… */
export function ancestorLabel(index: number): string {
  if (index === 0) return "Father";
  if (index === 1) return "Grandfather";
  if (index === 2) return "Great-grandfather";
  return `${index - 1}× great-grandfather`;
}

export const ANCESTOR_MESSAGES = {
  fatherAlready: "This person already has a father, so ancestors can't be added here. Nothing was saved.",
  noNames: "Type at least one name.",
  tooMany: `At most ${MOST_ANCESTORS} names can be added at once.`,
  line: (n: number, message: string) => `Line ${n}: ${message}`,
} as const;

// Children: first name and gender for each, the surname shared. The other parent is one of the
// person's spouses, or not known.

/** The most children one save may add. */
export const MOST_CHILDREN = 20;

export const CHILDREN_MESSAGES = {
  noChildren: "Add at least one child.",
  tooMany: `At most ${MOST_CHILDREN} children can be added at once.`,
  otherParentNotSpouse: "The other parent must be one of this person's spouses.",
  otherParentSameGender: "The other parent must be of the other gender.",
  child: (n: number, message: string) => `Child ${n}: ${message}`,
} as const;
