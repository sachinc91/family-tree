// The person-record field rules (Vision Doc 1.1–1.1.5, 1.3, 1.5.3, 1.9), shared by the API,
// which enforces them, and the screens. Values are kept as plain text: nothing here (or
// anywhere) interprets markup (1.9).
import { PERSON_MESSAGES } from "./messages.ts";

export const GENDERS = ["MALE", "FEMALE"] as const; // 1.3: exactly these two
export type Gender = (typeof GENDERS)[number];

/** The text fields this unit owns, with their 1.1.3 limits and the names used in messages. */
export const TEXT_FIELDS = {
  fullName: { label: "Full name", max: 100 },
  contactNumber: { label: "Contact number", max: 20 },
  alternateContactNumber: { label: "Alternate contact number", max: 20 },
  homeAddress: { label: "Home address", max: 500 },
  mapLink: { label: "Map location link", max: 2000 },
} as const;
export type TextField = keyof typeof TEXT_FIELDS;

/** The fields of §11 PersonInput covered so far (UOW-04). Later units add the rest. */
export type PersonFields = {
  fullName: string;
  gender: Gender;
  contactNumber: string | null;
  alternateContactNumber: string | null;
  homeAddress: string | null;
  mapLink: string | null;
};

export type FieldError = { field: string | null; message: string };

export type CheckResult = { ok: true; value: PersonFields } | { ok: false; errors: FieldError[] };

const CONTACT_NUMBER = /^[0-9 +\-()]*$/; // 1.1.4: digits, spaces and + - ( ) only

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
export function checkPersonFields(input: Record<string, unknown>): CheckResult {
  const errors: FieldError[] = [];
  const values = Object.fromEntries(
    (Object.keys(TEXT_FIELDS) as TextField[]).map((field) => [field, clean(input[field])]),
  ) as Record<TextField, string | null>;

  // 1.1, 1.1.1: full name and gender are required.
  if (values.fullName === null) errors.push({ field: "fullName", message: PERSON_MESSAGES.noName });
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

  if (errors.length > 0 || values.fullName === null || !gender) return { ok: false, errors };
  return { ok: true, value: { ...values, fullName: values.fullName, gender } };
}
