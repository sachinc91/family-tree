// Sign-in, sign-out and the session check (Vision Doc 9.1, 9.2.1, 9.2.5, 9.2.6, 9.2.8,
// §7.1.1; §11 POST and DELETE /api/session).
import { and, desc, eq, gt, lt, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type { Context, MiddlewareHandler } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { MESSAGES, UNMATCHABLE_HASH, verifyPassword } from "@family-tree/shared";
import { admin, sessions, signInFailures } from "./db/schema.ts";
import type { AppEnv } from "./env.ts";

export const SESSION_COOKIE = "session";
const SESSION_DAYS = 30; // 9.2.5: fixed, not extended by use
const DAY_MS = 24 * 60 * 60 * 1000;

// 9.2.6: 5 wrong attempts within 15 minutes lock sign-in for the next 15 minutes.
const LOCK_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;

const COOKIE_OPTIONS = {
  // §7.1.1: unreadable by page scripts, never sent by other sites.
  httpOnly: true,
  sameSite: "Strict",
  path: "/",
} as const;

/**
 * §7.1.1: the cookie is sent only over HTTPS. The live site is HTTPS, so it always gets
 * "Secure" there. The local development server is plain HTTP, where Safari refuses to keep a
 * Secure cookie at all, so the flag is left off for it; nothing reaches it from outside.
 */
function cookieOptions(c: Context<AppEnv>) {
  return { ...COOKIE_OPTIONS, secure: new URL(c.req.url).protocol === "https:" };
}

function toHex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(text: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

function newSessionToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

/** 9.2.1: the username ignores upper/lower case and leading/trailing spaces. */
function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

function wrongCredentials(c: Context<AppEnv>) {
  return c.json({ errors: [{ field: null, message: MESSAGES.wrongCredentials }] }, 401);
}

function tooManyAttempts(c: Context<AppEnv>) {
  return c.json({ errors: [{ field: null, message: MESSAGES.tooManyAttempts }] }, 429);
}

/** 9.2.8: sessions remember which password hash they were started under. */
function passwordFingerprint(passwordHash: string): Promise<string> {
  return sha256Hex(passwordHash);
}

type Db = ReturnType<typeof drizzle>;

/**
 * 9.2.6: locked while the last 5 wrong attempts fall within 15 minutes of each other and
 * the newest of them (the one that started the lock) is less than 15 minutes old.
 * Attempts made during a lock are never stored (9.2.6.2), so they can't extend it.
 */
async function isLocked(db: Db, now: number): Promise<boolean> {
  const recent = await db
    .select({ at: signInFailures.attemptedAt })
    .from(signInFailures)
    .orderBy(desc(signInFailures.attemptedAt))
    .limit(LOCK_ATTEMPTS);
  if (recent.length < LOCK_ATTEMPTS) return false;
  const lockStart = Date.parse(recent[0]!.at);
  const oldest = Date.parse(recent[LOCK_ATTEMPTS - 1]!.at);
  return lockStart - oldest <= LOCK_MS && now - lockStart < LOCK_MS;
}

async function recordWrongAttempt(db: Db, now: number): Promise<void> {
  await db.insert(signInFailures).values({ attemptedAt: new Date(now).toISOString() });
  // Rows older than two lock windows can never matter again.
  await db.delete(signInFailures).where(lt(signInFailures.attemptedAt, new Date(now - 2 * LOCK_MS).toISOString()));
}

export async function signIn(c: Context<AppEnv>) {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return wrongCredentials(c);
  }
  const { username, password } = (body ?? {}) as Record<string, unknown>;
  if (typeof username !== "string" || typeof password !== "string") return wrongCredentials(c);

  const db = drizzle(c.env.DB);
  const now = Date.now();
  // 9.2.6: while locked, every attempt is refused, even a correct one, and isn't counted.
  if (await isLocked(db, now)) return tooManyAttempts(c);

  const [account] = await db
    .select()
    .from(admin)
    .where(sql`lower(trim(${admin.username})) = ${normalizeUsername(username)}`)
    .limit(1);

  // Check a password even when the username is wrong, so the response time doesn't
  // reveal which one was wrong (9.2.1).
  const passwordMatches = await verifyPassword(password, account?.passwordHash ?? UNMATCHABLE_HASH);
  if (!account || !passwordMatches) {
    await recordWrongAttempt(db, now);
    return wrongCredentials(c);
  }

  // 9.2.6.1: a correct sign-in (when not locked) resets the count of wrong attempts.
  await db.delete(signInFailures);

  const token = newSessionToken();
  await db.insert(sessions).values({
    idHash: await sha256Hex(token),
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_DAYS * DAY_MS).toISOString(),
    passwordFingerprint: await passwordFingerprint(account.passwordHash),
  });

  setCookie(c, SESSION_COOKIE, token, { ...cookieOptions(c), maxAge: SESSION_DAYS * 24 * 60 * 60 });
  return c.body(null, 204);
}

/** 9.2.5 / §11 DELETE /api/session: ends this browser's session at once. */
export async function signOut(c: Context<AppEnv>) {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) {
    await drizzle(c.env.DB).delete(sessions).where(eq(sessions.idHash, await sha256Hex(token)));
  }
  deleteCookie(c, SESSION_COOKIE, cookieOptions(c));
  return c.body(null, 204);
}

/** 9.1 / §11: every /api route except sign-in needs a signed-in session; without one, 401 and no data. */
export const requireSession: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (c.req.method === "POST" && c.req.path === "/api/session") return next();

  const token = getCookie(c, SESSION_COOKIE);
  if (!token) return c.body(null, 401);

  const db = drizzle(c.env.DB);
  const [session] = await db
    .select({ fingerprint: sessions.passwordFingerprint })
    .from(sessions)
    .where(and(eq(sessions.idHash, await sha256Hex(token)), gt(sessions.expiresAt, new Date().toISOString())))
    .limit(1);
  if (!session?.fingerprint) return c.body(null, 401);

  // 9.2.8: a session started under an older password hash has ended.
  const [account] = await db.select({ passwordHash: admin.passwordHash }).from(admin).limit(1);
  if (!account || session.fingerprint !== (await passwordFingerprint(account.passwordHash))) {
    return c.body(null, 401);
  }

  return next();
};

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * §7.1.1: changes are accepted only from the site's own pages. A browser says where a
 * request came from (Sec-Fetch-Site, Origin); anything from another site is refused.
 * Requests that carry neither header don't come from a web page, so they're let through.
 * UNCONFIRMED: §11 names no status for this refusal; 403 with no body is provisional.
 */
export const sameSiteOnly: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (SAFE_METHODS.has(c.req.method)) return next();

  const fetchSite = c.req.header("Sec-Fetch-Site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") return c.body(null, 403);

  const origin = c.req.header("Origin");
  if (origin && origin !== new URL(c.req.url).origin) return c.body(null, 403);

  return next();
};
