// The person-record field rules (Vision Doc 1.1–1.1.5, 1.3–1.6, 1.8, 1.9), shared by the API,
// which enforces them, and the screens. Values are kept as plain text: nothing here (or
// anywhere) interprets markup (1.9).
import { PERSON_MESSAGES } from "./messages.ts";

export const GENDERS = ["MALE", "FEMALE"] as const; // 1.3: exactly these two
export type Gender = (typeof GENDERS)[number];

export const STATUSES = ["ALIVE", "DECEASED"] as const; // 1.6
export type Status = (typeof STATUSES)[number];

/** 1.4: a date is full (day, month, year), year-only (month and day null), or unknown (null). */
export type PartialDate = { year: number; month: number | null; day: number | null };

export const STORY_MAX = 2000; // 1.8.1

/** The text fields this unit owns, with their 1.1.3 limits and the names used in messages. */
export const TEXT_FIELDS = {
  firstName: { label: "First name", max: 50 },
  lastName: { label: "Last name", max: 50 },
  contactNumber: { label: "Contact number", max: 20 },
  alternateContactNumber: { label: "Alternate contact number", max: 20 },
  homeAddress: { label: "Home address", max: 500 },
  mapLink: { label: "Map location link", max: 2000 },
} as const;
export type TextField = keyof typeof TEXT_FIELDS;

/** The fields of §11 PersonInput covered so far (UOW-04). Later units add the rest. */
export type PersonFields = {
  firstName: string;
  lastName: string;
  gender: Gender;
  birthDate: PartialDate | null;
  status: Status;
  deathDate: PartialDate | null;
  story: string | null;
  contactNumber: string | null;
  alternateContactNumber: string | null;
  homeAddress: string | null;
  mapLink: string | null;
};

export type FieldError = { field: string | null; message: string };

export type CheckResult =
  | { ok: true; value: PersonFields; storyShortened: boolean }
  | { ok: false; errors: FieldError[] };

const CONTACT_NUMBER = /^[0-9 +\-()]*$/; // 1.1.4: digits, spaces and + - ( ) only

/**
 * A name as it is shown: each part starts with a capital (Owner, 2026-12-14). A part typed all
 * in one case ("ravi", "RAVI") has the rest lowered; mixed case ("McDonald") is left alone. The
 * stored name stays exactly as typed.
 */
export function titleCase(name: string): string {
  return name.replace(/[^\s\-']+/g, (part) => {
    const oneCase = part === part.toLowerCase() || part === part.toUpperCase();
    const rest = part.slice(1);
    return part.charAt(0).toUpperCase() + (oneCase ? rest.toLowerCase() : rest);
  });
}

/** 1.1.3: "{Field name} can be up to {n} characters.", with the number written as 2,000. */
export function tooLongMessage(field: TextField): string {
  const { label, max } = TEXT_FIELDS[field];
  return `${label} can be up to ${max.toLocaleString("en-US")} characters.`;
}

/** 1.5.3: a valid web URL starting with http:// or https://. */
function isWebLink(value: string): boolean {
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && url.hostname.length > 0;
  } catch {
    return false;
  }
}

/**
 * UNCONFIRMED (not in the Vision Doc; provisional, 2026-12-13): a date must be one of the
 * three 1.4 shapes and a real calendar date. A day or month without a year, a day without a
 * month, or a date like 31/02 is refused. Message wording under the owner's "you can decide
 * the error message" (1.10). Not asserted by any test.
 */
export function dateMessage(label: string): string {
  return `${label} must be a real date, or the year alone.`;
}

function toNumber(value: unknown): number | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : typeof value === "string" && /^\s*\d+\s*$/.test(value) ? Number(value) : NaN;
  return Number.isInteger(n) ? n : undefined; // undefined: present but not a whole number
}

/** Returns the date, null for unknown, or undefined when it isn't a real 1.4 date. */
export function readDate(value: unknown): PartialDate | null | undefined {
  if (value === null || value === undefined) return null;
  if (typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  const year = toNumber(raw.year);
  const month = toNumber(raw.month);
  const day = toNumber(raw.day);
  if (year === undefined || month === undefined || day === undefined) return undefined;
  if (year === null) return month === null && day === null ? null : undefined;
  if (year < 1 || year > 9999) return undefined;
  if (month === null && day === null) return { year, month: null, day: null };
  if (month === null || day === null || month < 1 || month > 12 || day < 1) return undefined;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day <= daysInMonth ? { year, month, day } : undefined;
}

/** 1.1.2: trim; an empty result means the field is left empty. */
function clean(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

/**
 * Checks a submitted person against every field rule at once and returns every broken
 * rule together (2.10), or the cleaned values to save. Nothing is saved on any error (1.1.5).
 */
export function checkPersonFields(input: Record<string, unknown>, today?: PartialDate): CheckResult {
  const errors: FieldError[] = [];
  const values = Object.fromEntries(
    (Object.keys(TEXT_FIELDS) as TextField[]).map((field) => [field, clean(input[field])]),
  ) as Record<TextField, string | null>;

  // 1.1, 1.1.1: first name, last name and gender are required.
  if (values.firstName === null) errors.push({ field: "firstName", message: PERSON_MESSAGES.noFirstName });
  if (values.lastName === null) errors.push({ field: "lastName", message: PERSON_MESSAGES.noLastName });
  const gender = GENDERS.find((g) => g === input.gender);
  if (!gender) errors.push({ field: "gender", message: PERSON_MESSAGES.noGender });

  // 1.1.4 and 1.5.3: formats.
  for (const field of ["contactNumber", "alternateContactNumber"] as const) {
    const value = values[field];
    if (value !== null && !CONTACT_NUMBER.test(value)) {
      errors.push({ field, message: PERSON_MESSAGES.contactFormat });
    }
  }
  if (values.mapLink !== null && !isWebLink(values.mapLink)) {
    errors.push({ field: "mapLink", message: PERSON_MESSAGES.mapLinkFormat });
  }

  // 1.1.3: maximum lengths, counted after trimming.
  for (const field of Object.keys(TEXT_FIELDS) as TextField[]) {
    const value = values[field];
    if (value !== null && value.length > TEXT_FIELDS[field].max) {
      errors.push({ field, message: tooLongMessage(field) });
    }
  }

  // 1.4: dates. 1.6: status defaults to alive; 1.6.2: an alive person has no death date,
  // so one sent with "alive" is dropped (cleared automatically), not refused.
  const birthDate = readDate(input.birthDate);
  if (birthDate === undefined) errors.push({ field: "birthDate", message: dateMessage("Birth date") });
  const status = STATUSES.find((s) => s === input.status) ?? "ALIVE";
  const sentDeathDate = status === "DECEASED" ? readDate(input.deathDate) : null;
  if (sentDeathDate === undefined) errors.push({ field: "deathDate", message: dateMessage("Death date") });

  // 2.9.1, 2.9.4.1: death on or after birth (the same day is allowed); when either is
  // year-only, they can't be in the same year.
  if (birthDate && sentDeathDate) {
    const yearOnly = birthDate.month === null || sentDeathDate.month === null;
    if (sentDeathDate.year < birthDate.year || (!yearOnly && compareDays(sentDeathDate, birthDate) < 0)) {
      errors.push({ field: "deathDate", message: PERSON_MESSAGES.deathBeforeBirth });
    } else if (yearOnly && sentDeathDate.year === birthDate.year) {
      errors.push({ field: "deathDate", message: PERSON_MESSAGES.sameYearBirthDeath });
    }
  }
  // 2.9.3, 2.9.5: no date after today, the admin's device date.
  if (today) {
    if (birthDate && isFuture(birthDate, today)) errors.push({ field: "birthDate", message: PERSON_MESSAGES.futureDate("Birth") });
    if (sentDeathDate && isFuture(sentDeathDate, today)) errors.push({ field: "deathDate", message: PERSON_MESSAGES.futureDate("Death") });
  }

  // 1.8.2: a story over 2,000 characters is cut, not refused.
  const fullStory = clean(input.story);
  const storyShortened = fullStory !== null && fullStory.length > STORY_MAX;
  const story = storyShortened ? fullStory.slice(0, STORY_MAX) : fullStory;

  if (errors.length > 0 || values.firstName === null || values.lastName === null || !gender || birthDate === undefined || sentDeathDate === undefined) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: { ...values, firstName: values.firstName, lastName: values.lastName, gender, birthDate, status, deathDate: sentDeathDate, story },
    storyShortened,
  };
}

/**
 * 2.8 and 2.9.4.2: is this parent's birth date possible for this child's?
 * - either date unknown: nothing to check
 * - either date year-only: the parent's year must be earlier ("earlierYear" when the same year)
 * - both full: the parent must be born before the child, not on the same day ("bornBefore")
 */
export function parentBirthProblem(parent: PartialDate | null, child: PartialDate | null): "bornBefore" | "earlierYear" | null {
  if (!parent || !child) return null;
  if (parent.month === null || child.month === null) {
    if (parent.year > child.year) return "bornBefore";
    return parent.year === child.year ? "earlierYear" : null;
  }
  const key = (d: PartialDate) => d.year * 10000 + d.month! * 100 + d.day!;
  return key(parent) >= key(child) ? "bornBefore" : null;
}

export const SPOUSE_STATUSES = ["CURRENT", "DIVORCED", "WIDOWED"] as const; // 2.6
export type SpouseStatus = (typeof SPOUSE_STATUSES)[number];

const dayKey = (d: PartialDate) => d.year * 10000 + (d.month ?? 0) * 100 + (d.day ?? 0);

/** Compares two full dates by day: negative when a is earlier. */
function compareDays(a: PartialDate, b: PartialDate): number {
  return dayKey(a) - dayKey(b);
}

/** 2.9.3, 2.9.5: is this date after today (the admin's device date)? A year-only date by its year. */
export function isFuture(date: PartialDate | null, today: PartialDate): boolean {
  if (!date) return false;
  if (date.month === null) return date.year > today.year;
  return dayKey(date) > dayKey(today);
}

/**
 * 2.9.2, 2.9.4.3, 2.9.4.4: is a marriage date outside this spouse's lifetime?
 * - Before birth is outside. When the marriage or the birth is year-only, the same year
 *   counts as outside too (2.9.4.3, 2.9.4.4).
 * - After death is outside. When the marriage or the death is year-only, the same year is
 *   allowed (2.9.4.3, 2.9.4.4).
 */
export function outsideLifetime(marriage: PartialDate | null, birth: PartialDate | null, death: PartialDate | null): boolean {
  if (!marriage) return false;
  if (birth) {
    if (marriage.month === null || birth.month === null) {
      if (marriage.year <= birth.year) return true;
    } else if (dayKey(marriage) < dayKey(birth)) return true;
  }
  if (death) {
    if (marriage.month === null || death.month === null) {
      if (marriage.year > death.year) return true;
    } else if (dayKey(marriage) > dayKey(death)) return true;
  }
  return false;
}

/**
 * The line under a node's name (6.2), exactly as written. "today" is the admin's device
 * date (2.9.5). Ages are whole years; with a year-only birth date, the current year minus
 * the birth year (6.2.1). No "c." or other marker is ever added (6.2.1, 6.2.2).
 */
export function nodeLine(
  person: { status: Status; birthDate: PartialDate | null; deathDate: PartialDate | null },
  today: PartialDate,
): string {
  const { status, birthDate: birth, deathDate: death } = person;
  if (status === "DECEASED") {
    if (!birth && !death) return "Deceased"; // 6.2.5
    return `${birth ? birth.year : "?"} – ${death ? death.year : "?"}`; // 6.2.2, 6.2.4
  }
  if (!birth) return "Age unknown"; // 6.2.3
  let age = today.year - birth.year;
  if (birth.month !== null && birth.day !== null && today.month !== null && today.day !== null) {
    const birthdayNotYet = today.month < birth.month || (today.month === birth.month && today.day < birth.day);
    if (birthdayNotYet) age -= 1;
  }
  return `Age ${age}`; // 6.2.1
}
