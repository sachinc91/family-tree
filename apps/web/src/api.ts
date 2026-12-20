// Calls to the API (Vision Doc §11). Same origin, so the session cookie goes along by itself.
import { PHOTO_MESSAGES } from "@family-tree/shared";

export type Me = { signedIn: false } | { signedIn: true; ownPersonId: string | null; treeIsEmpty: boolean };

/** GET /api/me: 200 means signed in, 401 means not (9.1). */
export async function fetchMe(): Promise<Me> {
  const response = await fetch("/api/me");
  if (response.status === 401) return { signedIn: false };
  if (!response.ok) throw new Error(`GET /api/me failed with ${response.status}`);
  const body = (await response.json()) as { ownPersonId: string | null; treeIsEmpty: boolean };
  return { signedIn: true, ownPersonId: body.ownPersonId, treeIsEmpty: body.treeIsEmpty };
}

/** PUT /api/me (7.1): makes this person the admin's own record. */
export async function setOwnRecord(personId: string): Promise<void> {
  const response = await fetch("/api/me", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ personId }),
  });
  if (!response.ok) throw new Error(`PUT /api/me failed with ${response.status}`);
}

export type SignInResult = { ok: true } | { ok: false; message: string | null };

/** POST /api/session (9.2.1). On failure, the message is the server's §4 string. */
export async function signIn(username: string, password: string): Promise<SignInResult> {
  const response = await fetch("/api/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (response.ok) return { ok: true };
  try {
    const body = (await response.json()) as { errors?: { message?: string }[] };
    return { ok: false, message: body.errors?.[0]?.message ?? null };
  } catch {
    return { ok: false, message: null };
  }
}

/** DELETE /api/session (9.2.5): ends this browser's session. */
export async function signOut(): Promise<void> {
  await fetch("/api/session", { method: "DELETE" });
}

/** A date as typed in the three boxes (§8.3). All empty means unknown. */
export type DateBoxes = { day: string; month: string; year: string };

/**
 * A father or mother on the form (§11 PersonInput): an existing person, a new person to
 * create with the save (3.1, 1.11.2), or unknown (null).
 */
export type ParentChoice =
  | { kind: "existing"; id: string; fullName: string; lastName: string }
  | { kind: "new"; firstName: string; lastName: string; gender: "MALE" | "FEMALE" | null; birthDate: DateBoxes }
  | null;

export type SpouseStatus = "CURRENT" | "DIVORCED" | "WIDOWED";

/**
 * One spouse on the form (2.6, §11 PersonInput.spouses). `who` is null while the admin is
 * still picking or creating the person (3.1).
 */
export type SpouseEntry = {
  key: string;
  who: Exclude<ParentChoice, null> | null;
  status: SpouseStatus | null;
  marriageDate: DateBoxes;
};

/** The person fields built so far (§11 Person / PersonInput, UOW-04 to UOW-07), as the form holds them. */
export type PersonFields = {
  /** 4.2: the version the admin opened (0 on "Add person"). */
  version: number;
  firstName: string;
  lastName: string;
  gender: "MALE" | "FEMALE" | null;
  birthDate: DateBoxes;
  status: "ALIVE" | "DECEASED";
  deathDate: DateBoxes;
  contactNumber: string;
  alternateContactNumber: string;
  homeAddress: string;
  mapLink: string;
  story: string;
  father: ParentChoice;
  mother: ParentChoice;
  spouses: SpouseEntry[];
};

export const NO_DATE: DateBoxes = { day: "", month: "", year: "" };

export type FieldError = { field: string | null; message: string };

export type SaveResult =
  | { ok: true; id: string; storyShortened: boolean }
  | { ok: false; errors: FieldError[] }
  /** 4.2: saved somewhere else since it was opened; nothing was saved. */
  | { ok: false; conflict: PersonFields };

type ApiDate = { year: number; month: number | null; day: number | null } | null;

function toBoxes(date: ApiDate): DateBoxes {
  if (!date) return NO_DATE;
  return { day: date.day?.toString() ?? "", month: date.month?.toString() ?? "", year: date.year.toString() };
}

/** Boxes to the API's shape. Anything that isn't a whole number goes as typed, for the API to refuse. */
function fromBoxes(boxes: DateBoxes): unknown {
  const part = (text: string) => {
    const trimmed = text.trim();
    if (trimmed === "") return null;
    return /^\d+$/.test(trimmed) ? Number(trimmed) : trimmed;
  };
  const date = { year: part(boxes.year), month: part(boxes.month), day: part(boxes.day) };
  return date.year === null && date.month === null && date.day === null ? null : date;
}

/** GET /api/people/{id}; empty fields come back as "" for the form. */
export async function fetchPerson(id: string): Promise<PersonFields | null> {
  const response = await fetch(`/api/people/${encodeURIComponent(id)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GET /api/people/${id} failed with ${response.status}`);
  return toFields((await response.json()) as Record<string, unknown>);
}

/** §11 Person to what the form holds. */
function toFields(body: Record<string, unknown>): PersonFields {
  const text = (key: string) => (typeof body[key] === "string" ? (body[key] as string) : "");
  return {
    version: typeof body.version === "number" ? body.version : 0,
    firstName: text("firstName"),
    lastName: text("lastName"),
    gender: (body.gender as PersonFields["gender"]) ?? null,
    birthDate: toBoxes(body.birthDate as ApiDate),
    status: body.status === "DECEASED" ? "DECEASED" : "ALIVE",
    deathDate: toBoxes(body.deathDate as ApiDate),
    contactNumber: text("contactNumber"),
    alternateContactNumber: text("alternateContactNumber"),
    homeAddress: text("homeAddress"),
    mapLink: text("mapLink"),
    story: text("story"),
    father: toChoice(body.father),
    mother: toChoice(body.mother),
    spouses: ((body.spouses as { person: { id: string; fullName: string; lastName: string }; status: SpouseStatus; marriageDate: ApiDate }[]) ?? []).map(
      (s) => ({
        key: s.person.id,
        who: { kind: "existing", id: s.person.id, fullName: s.person.fullName, lastName: s.person.lastName },
        status: s.status,
        marriageDate: toBoxes(s.marriageDate),
      }),
    ),
  };
}

function toChoice(link: unknown): ParentChoice {
  if (!link || typeof link !== "object") return null;
  const { id, fullName, lastName } = link as { id: string; fullName: string; lastName: string };
  return { kind: "existing", id, fullName, lastName };
}

function fromChoice(choice: ParentChoice): unknown {
  if (!choice) return null;
  if (choice.kind === "existing") return { id: choice.id };
  return { new: { firstName: choice.firstName, lastName: choice.lastName, gender: choice.gender, birthDate: fromBoxes(choice.birthDate) } };
}

/** §11 PersonSummary: who they are, the 6.2 line, and the photo. */
export type PersonSummary = {
  id: string;
  fullName: string;
  lastName: string;
  gender: "MALE" | "FEMALE";
  nodeLine: string;
  profilePhotoId: string | null;
  birthDate: { year: number; month: number | null; day: number | null } | null;
};

/** GET /api/people?search= (8.2). */
export async function searchPeople(text: string): Promise<PersonSummary[]> {
  const response = await fetch(`/api/people?search=${encodeURIComponent(text)}&today=${todayParam()}`);
  if (!response.ok) throw new Error(`Search failed with ${response.status}`);
  return (await response.json()) as PersonSummary[];
}

/** The device's date as YYYY-MM-DD, for the 6.2 line (2.9.5). */
function todayParam(): string {
  const t = deviceToday();
  return `${t.year}-${String(t.month).padStart(2, "0")}-${String(t.day).padStart(2, "0")}`;
}

/** One relative on the full record, with the label they have to this person (6.6). */
export type Relative = { label: string; id: string; fullName: string };

/** PUT /api/people/{id}/profile-photo (1.7.2): marks a photo, or clears it with null (1.7.3). */
export async function setProfilePhoto(personId: string, photoId: string | null): Promise<void> {
  const response = await fetch(`/api/people/${encodeURIComponent(personId)}/profile-photo`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ photoId }),
  });
  if (!response.ok) throw new Error(`PUT profile-photo failed with ${response.status}`);
}

/** DELETE /api/photos/{id} (1.7.7): the photo is gone for good. */
export async function deletePhoto(photoId: string): Promise<void> {
  const response = await fetch(`/api/photos/${encodeURIComponent(photoId)}`, { method: "DELETE" });
  if (!response.ok && response.status !== 404) throw new Error(`DELETE /api/photos failed with ${response.status}`);
}

/** DELETE /api/people/{id} (5): the person is hidden everywhere; nothing restores them (5.2). */
export async function deletePerson(id: string, answer: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const response = await fetch(`/api/people/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answer }),
  });
  if (response.status === 403) return { ok: false, message: ((await response.json()) as { message: string }).message };
  if (!response.ok && response.status !== 404) throw new Error(`DELETE /api/people/${id} failed with ${response.status}`);
  return { ok: true };
}

/** GET /api/people/{id} as the full record shows it (6.5, 6.6). */
export type PersonDetails = {
  id: string;
  fullName: string;
  lastName: string;
  /** "Add family": ancestors can be added only when this is null. */
  father: { id: string } | null;
  /** "Add family": the other parent of new children is picked from these. */
  spouses: { person: { id: string; fullName: string; lastName: string }; status: SpouseStatus }[];
  gender: "MALE" | "FEMALE";
  birthDate: ApiDate;
  status: "ALIVE" | "DECEASED";
  deathDate: ApiDate;
  contactNumber: string;
  alternateContactNumber: string;
  homeAddress: string;
  mapLink: string;
  story: string;
  relatives: Relative[];
  photos: Photo[];
  profilePhotoId: string | null;
};

/** A stored photo (1.7.5): always a JPG, at most 2,048 px and 500 KB. */
export type Photo = { id: string; width: number; height: number; bytes: number };

export type UploadResult = { ok: true; photo: Photo } | { ok: false; message: string };

/**
 * POST /api/people/{id}/photos (§11): the browser-compressed JPG. 507 means photo storage is
 * full (1.7.6), 422 means the person already has 20 photos (1.7.4).
 */
export async function uploadPhoto(personId: string, jpg: Blob): Promise<UploadResult> {
  const response = await fetch(`/api/people/${encodeURIComponent(personId)}/photos`, {
    method: "POST",
    headers: { "content-type": "image/jpeg" },
    body: jpg,
  });
  if (response.status === 201) return { ok: true, photo: (await response.json()) as Photo };
  const body = (await response.json().catch(() => null)) as { errors?: { message: string }[] } | null;
  return { ok: false, message: body?.errors?.[0]?.message ?? PHOTO_MESSAGES.photoRefused };
}

/** One new ancestor as sent: the father first, then his father, and so on. */
export type NewAncestor = { firstName: string; lastName: string; deceased: boolean };

/** One new child as sent. */
export type NewChild = { firstName: string; lastName: string; gender: "MALE" | "FEMALE" };

export type QuickAddResult = { ok: true } | { ok: false; messages: string[] };

/** "Add family" saves (Owner, 2026-12-20). 409 and 422 carry the messages to show; nothing was saved. */
async function quickAdd(path: string, body: unknown): Promise<QuickAddResult> {
  const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (response.status === 201) return { ok: true };
  if (response.status === 404) return { ok: false, messages: ["This person no longer exists."] };
  if (response.status === 409 || response.status === 422) {
    const refused = (await response.json()) as { errors: FieldError[] };
    return { ok: false, messages: refused.errors.map((e) => e.message) };
  }
  throw new Error(`POST ${path} failed with ${response.status}`);
}

/** POST /api/people/{id}/ancestors: 409 means a father is already set. */
export const addAncestors = (personId: string, ancestors: NewAncestor[]) =>
  quickAdd(`/api/people/${encodeURIComponent(personId)}/ancestors`, { ancestors });

/** POST /api/people/{id}/children: the other parent is one of the person's spouses, or null. */
export const addChildren = (personId: string, otherParentId: string | null, children: NewChild[]) =>
  quickAdd(`/api/people/${encodeURIComponent(personId)}/children`, { otherParentId, children });

export async function fetchDetails(id: string): Promise<PersonDetails | null> {
  const response = await fetch(`/api/people/${encodeURIComponent(id)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GET /api/people/${id} failed with ${response.status}`);
  return (await response.json()) as PersonDetails;
}

/** 8.3: a date is shown as dd/mm/yyyy, or the year alone when only the year is known. */
export function formatDate(date: ApiDate): string {
  if (!date) return "";
  if (date.month === null || date.day === null) return String(date.year);
  return `${String(date.day).padStart(2, "0")}/${String(date.month).padStart(2, "0")}/${date.year}`;
}

/** 2.9.5: "today" is the date on the admin's own device. */
function deviceToday() {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

/** §11 PersonSummary as the tree gets it, with the 6.2 line worked out for today (2.9.5). */
export type TreePerson = PersonSummary & { relativeIds: string[] };

export type TreeLink =
  | { kind: "parent"; role: "father" | "mother"; parentId: string; childId: string }
  | { kind: "spouse"; a: string; b: string; status: SpouseStatus };

export type Around = { people: TreePerson[]; links: TreeLink[] };

/** GET /api/people/{id}/around (6.1): the person and one generation around them; null if missing. */
export async function fetchAround(id: string): Promise<Around | null> {
  const response = await fetch(`/api/people/${encodeURIComponent(id)}/around?today=${todayParam()}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GET /api/people/${id}/around failed with ${response.status}`);
  return (await response.json()) as Around;
}

/** GET /api/people/{id}/family: everyone connected to the person, for "Expand all". */
export async function fetchFamily(id: string): Promise<Around> {
  const response = await fetch(`/api/people/${encodeURIComponent(id)}/family?today=${todayParam()}`);
  if (!response.ok) throw new Error(`GET /api/people/${id}/family failed with ${response.status}`);
  return (await response.json()) as Around;
}

/** POST /api/people (no id) or PUT /api/people/{id}. A 422 carries every broken rule (2.10). */
export async function savePerson(id: string | null, fields: PersonFields): Promise<SaveResult> {
  const body = {
    ...fields,
    birthDate: fromBoxes(fields.birthDate),
    deathDate: fields.status === "DECEASED" ? fromBoxes(fields.deathDate) : null,
    father: fromChoice(fields.father),
    mother: fromChoice(fields.mother),
    spouses: fields.spouses
      .filter((s) => s.who !== null)
      .map((s) => ({ person: fromChoice(s.who), status: s.status, marriageDate: fromBoxes(s.marriageDate) })),
    today: deviceToday(),
  };
  const response = await fetch(id ? `/api/people/${encodeURIComponent(id)}` : "/api/people", {
    method: id ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (response.ok) {
    const saved = (await response.json()) as { id: string; storyShortened?: boolean };
    return { ok: true, id: saved.id, storyShortened: saved.storyShortened === true };
  }
  if (response.status === 409) {
    const { current } = (await response.json()) as { current: Record<string, unknown> };
    return { ok: false, conflict: toFields(current) };
  }
  if (response.status === 422) {
    const refused = (await response.json()) as { errors: FieldError[] };
    return { ok: false, errors: refused.errors };
  }
  throw new Error(`Saving the person failed with ${response.status}`);
}
