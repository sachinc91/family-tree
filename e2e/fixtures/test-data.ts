// Shared e2e test data (fictional people and credentials), from Vision Doc §14.
// Owned by UOW-20; started here by UOW-01's test-first pass.

/** The admin credentials every sign-in test uses (password as in AC-ft-172–174). */
export const ADMIN = {
  username: "admin",
  password: "family-tree-77",
} as const;

/** One person, seeded so that "no person's name appears" can actually fail (AC-ft-109). */
export const SEEDED_PERSON = {
  id: "seed-ravi",
  fullName: "Ravi Mehta",
  gender: "MALE",
} as const;

/** The literal §4 / §8 strings the sign-in tests look for. */
export const TEXT = {
  usernameLabel: "Username",
  passwordLabel: "Password",
  signInButton: "Sign in",
  wrongCredentials: "Username or password is incorrect.", // 9.2.1
  tooManyAttempts: "Too many attempts. Try again in 15 minutes.", // 9.2.6
  signOutButton: "Sign out", // 9.2.5
} as const;

/** Test id the tree screen carries; the tree page lives at "/". */
export const TREE_SCREEN_TESTID = "tree-screen";

/**
 * The first and last word of a test name, as the two boxes (or two columns) take them. A one-word
 * name has no last name.
 */
export function nameParts(fullName: string): { firstName: string; lastName: string } {
  const words = fullName.trim().split(" ");
  return { firstName: words[0]!, lastName: words.slice(1).join(" ") };
}

/**
 * The middle name comes from a person's father or husband. These let a test name people by first
 * and last name: `anyMiddle("Delete Arun Mehta?")` also matches "Delete Arun Ravi Mehta?". The
 * middle names themselves are checked in uow-22-names.spec.ts.
 */
const SURNAMES = "Mehta|Shah|Joshi|Rao|Chinchwade|Patil|Pawar|Shinde|Jadhav|More";

export const anyMiddle = (text: string) =>
  text
    .replace(/[.*+?^${}()|[\]\\]/g, (c) => `\\${c}`)
    .replace(new RegExp(` (?=(?:${SURNAMES})\\b)`, "g"), "(?: [^ ]+)? ");

/** The whole of an element's text or name, middle names aside. */
export const named = (text: string) => new RegExp(`^${anyMiddle(text)}$`);

/** A stored or listed name with the middle name taken out. */
export const plain = (text: string) => text.replace(new RegExp(` [^ :]+(?= (?:${SURNAMES})\\b)`, "g"), (word, at: number) => (text.slice(0, at).endsWith(":") ? word : ""));

/** UOW-04: a second seeded person, "Arun" in the ACs (AC-ft-29–31, 75, 123–129). */
export const ARUN = { id: "seed-arun", fullName: "Arun Mehta", gender: "MALE" } as const;

/** UOW-06: a seeded woman, "Sita" in the ACs (AC-ft-33, 49, 72). */
export const SITA = { id: "seed-sita", fullName: "Sita Mehta", gender: "FEMALE" } as const;

/** The Add / Edit person form (§8.1) and its §4 messages (1.1.1, 1.1.3, 1.1.4, 1.5.3). */
export const FORM = {
  addPersonButton: "Add person",
  firstName: "First name",
  lastName: "Last name",
  gender: "Gender",
  male: "Male",
  female: "Female",
  contactNumber: "Contact number",
  alternateContactNumber: "Alternate contact number",
  homeAddress: "Home address",
  mapLink: "Map location link",
  // UOW-05 (§8.1, 8.3): dates are three boxes; status is Alive / Deceased; story has a counter.
  birthDate: "Birth date",
  deathDate: "Death date",
  day: "Day",
  month: "Month",
  year: "Year",
  status: "Status",
  alive: "Alive",
  deceased: "Deceased",
  story: "Story",
  // UOW-06 (§8.1, 3.1): Father and Mother each pick an existing person or create a new one.
  father: "Father",
  mother: "Mother",
  pickerSearch: "Search for a person",
  createNewPerson: "Create a new person",
  newPersonFirstName: "New person's first name",
  newPersonLastName: "New person's last name",
  newPersonGender: "New person's gender",
  newPersonBirthDate: "New person's birth date",
  // UOW-09 (4.2): the concurrent-edit message.
  overwrite: "Overwrite with my changes",
  discard: "Discard my changes",
  removeLink: "Remove",
  // UOW-07 (§8.1, 2.6): Spouses, each with a status and a marriage date.
  spouses: "Spouses",
  addSpouse: "Add spouse",
  newSpouse: "New spouse",
  spouseEntry: (fullName: string) => `Spouse: ${fullName}`,
  spouseStatus: "Spouse status",
  current: "Current",
  divorced: "Divorced",
  widowed: "Widowed",
  marriageDate: "Marriage date",
  save: "Save",
  cancel: "Cancel",
  /** Edit opens from "View details" (§8.1, UOW-12); until then the tests use its address. */
  editPath: (id: string) => `/people/${id}/edit`,
} as const;

export const PERSON_MESSAGES = {
  noFirstName: "Enter a first name.",
  noLastName: "Enter a last name.",
  noGender: "Choose a gender.",
  firstNameTooLong: "First name can be up to 50 characters.",
  lastNameTooLong: "Last name can be up to 50 characters.",
  addressTooLong: "Home address can be up to 500 characters.",
  contactTooLong: "Contact number can be up to 20 characters.",
  mapLinkTooLong: "Map location link can be up to 2,000 characters.",
  contactFormat: "Enter a contact number using digits, spaces and + - ( ) only.",
  mapLinkFormat: "Enter a valid web link starting with http:// or https://.",
  storyShortened: "Story was shortened to 2,000 characters.", // 1.8.2
  ownAncestor: (fullName: string) => `This would make ${fullName} their own ancestor.`, // 2.7.1
  fatherMale: "A father must be Male.", // 2.7.4
  motherFemale: "A mother must be Female.", // 2.7.4
  parentBornBefore: "A parent must be born before their child.", // 2.8
  parentEarlierYear: "A parent must be born in an earlier year than their child when only the year is known.", // 2.9.4.2
  spouseOfOwn: (fullName: string, relative: "parent" | "child" | "sibling") =>
    `${fullName} can't be the spouse of their own ${relative}.`, // 2.7.3
  spouseAlsoParent: (spouse: string, person: string, role: "father" | "mother") =>
    `${spouse} is already ${person}'s spouse and can't also be their ${role}.`, // 2.7.3
  ownSpouse: (fullName: string) => `${fullName} can't be their own spouse.`, // 2.7.5
  alreadySpouse: (fullName: string, other: string) => `${fullName} is already ${other}'s spouse.`, // 2.7.6
  marriageWithinLifetimes: "Marriage date must be within both spouses' lifetimes.", // 2.9.2
  futureDate: (which: "Birth" | "Death" | "Marriage") => `${which} date can't be in the future.`, // 2.9.3
  deathBeforeBirth: "Death date can't be before the birth date.", // 2.9.1
  changedElsewhere: "This person was changed somewhere else after you opened them.", // 4.2
  sameYearBirthDeath: "Birth and death can't be in the same year when only the year is known.", // 2.9.4.1
} as const;

/**
 * UOW-10: the tree (§6). Node lines (6.2) are the literal Vision Doc strings. The line
 * labels are this site's own accessible names for drawn relationships (not Vision Doc
 * strings); they let a test check that a relationship is drawn, not just that a node shows.
 */
export const TREE = {
  canvas: "Family tree",
  viewDetails: "View details", // 6.4
  parentLine: (parent: string, role: "father" | "mother", child: string) => `${parent} is the ${role} of ${child}`,
  spouseLine: (a: string, b: string) => `${a} and ${b} are spouses`,
} as const;
