// Sign-in and the session check (Vision Doc 9.1, 9.2.1; §11 POST /api/session).
import { and, eq, gt, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type { Context, MiddlewareHandler } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { MESSAGES, UNMATCHABLE_HASH, verifyPassword } from "@family-tree/shared";
import { admin, sessions } from "./db/schema.ts";
import type { AppEnv } from "./env.ts";

export const SESSION_COOKIE = "session";
const SESSION_DAYS = 30; // 9.2.5 (tested in UOW-03)
const DAY_MS = 24 * 60 * 60 * 1000;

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
  const [account] = await db
    .select()
    .from(admin)
    .where(sql`lower(trim(${admin.username})) = ${normalizeUsername(username)}`)
    .limit(1);

  // Check a password even when the username is wrong, so the response time doesn't
  // reveal which one was wrong (9.2.1).
  const passwordMatches = await verifyPassword(password, account?.passwordHash ?? UNMATCHABLE_HASH);
  if (!account || !passwordMatches) return wrongCredentials(c);

  const token = newSessionToken();
  const now = Date.now();
  await db.insert(sessions).values({
    idHash: await sha256Hex(token),
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_DAYS * DAY_MS).toISOString(),
  });

  // §7.1.1: sent only over HTTPS, unreadable by page scripts, never sent by other sites.
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "Strict",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return c.body(null, 204);
}

/** 9.1 / §11: every /api route except sign-in needs a signed-in session; without one, 401 and no data. */
export const requireSession: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (c.req.method === "POST" && c.req.path === "/api/session") return next();

  const token = getCookie(c, SESSION_COOKIE);
  if (!token) return c.body(null, 401);

  const db = drizzle(c.env.DB);
  const [session] = await db
    .select({ idHash: sessions.idHash })
    .from(sessions)
    .where(and(eq(sessions.idHash, await sha256Hex(token)), gt(sessions.expiresAt, new Date().toISOString())))
    .limit(1);
  if (!session) return c.body(null, 401);

  return next();
};
