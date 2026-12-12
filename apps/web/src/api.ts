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
