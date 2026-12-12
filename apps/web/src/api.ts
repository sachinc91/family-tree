// Calls to the API (Vision Doc §11). Same origin, so the session cookie goes along by itself.

export type Me = { signedIn: false } | { signedIn: true; ownPersonId: string | null };

/** GET /api/me: 200 means signed in, 401 means not (9.1). */
export async function fetchMe(): Promise<Me> {
  const response = await fetch("/api/me");
  if (response.status === 401) return { signedIn: false };
  if (!response.ok) throw new Error(`GET /api/me failed with ${response.status}`);
  const body = (await response.json()) as { ownPersonId: string | null };
  return { signedIn: true, ownPersonId: body.ownPersonId };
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

/** The person fields built so far (§11 Person / PersonInput, UOW-04). */
export type PersonFields = {
  fullName: string;
  gender: "MALE" | "FEMALE" | null;
  contactNumber: string;
  alternateContactNumber: string;
  homeAddress: string;
  mapLink: string;
};

export type FieldError = { field: string | null; message: string };

export type SaveResult = { ok: true; id: string } | { ok: false; errors: FieldError[] };

/** GET /api/people/{id}; empty fields come back as "" for the form. */
export async function fetchPerson(id: string): Promise<PersonFields | null> {
  const response = await fetch(`/api/people/${encodeURIComponent(id)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GET /api/people/${id} failed with ${response.status}`);
  const body = (await response.json()) as Record<string, string | null>;
  return {
    fullName: body.fullName ?? "",
    gender: (body.gender as PersonFields["gender"]) ?? null,
    contactNumber: body.contactNumber ?? "",
    alternateContactNumber: body.alternateContactNumber ?? "",
    homeAddress: body.homeAddress ?? "",
    mapLink: body.mapLink ?? "",
  };
}

/** POST /api/people (no id) or PUT /api/people/{id}. A 422 carries every broken rule (2.10). */
export async function savePerson(id: string | null, fields: PersonFields): Promise<SaveResult> {
  const response = await fetch(id ? `/api/people/${encodeURIComponent(id)}` : "/api/people", {
    method: id ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(fields),
  });
  if (response.ok) {
    const body = (await response.json()) as { id: string };
    return { ok: true, id: body.id };
  }
  if (response.status === 422) {
    const body = (await response.json()) as { errors: FieldError[] };
    return { ok: false, errors: body.errors };
  }
  throw new Error(`Saving the person failed with ${response.status}`);
}
