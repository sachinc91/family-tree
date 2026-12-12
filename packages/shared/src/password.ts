// Password hashing (Vision Doc 9.2.4, 9.2.7). Uses the Web Crypto API, which both the
// Cloudflare Worker and Node (the hash command, the tests) provide as globalThis.crypto.
//
// Stored format: pbkdf2-sha256$<iterations>$<salt, base64>$<hash, base64>
// The iteration count travels with each hash, so it can be changed later without
// invalidating hashes already in the database.

/**
 * UNCONFIRMED (OQ-55 c): 100,000 is the maximum PBKDF2 iteration count Cloudflare
 * Workers accept. Whether it fits the free plan's per-request CPU limit at sign-in is
 * the owner's setup check; lower it there if it doesn't (9.2.4: "the strongest
 * setting that fits").
 */
export const PBKDF2_ITERATIONS = 100_000;

const ALGORITHM = "pbkdf2-sha256";
const SALT_BYTES = 16;
const HASH_BITS = 256;

const encoder = new TextEncoder();

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> | null {
  try {
    const binary = atob(text);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    key,
    HASH_BITS,
  );
  return new Uint8Array(bits);
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/** Hashes a password with a new random salt. Hashing the same password twice gives different hashes (9.2.7). */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await derive(password, salt, PBKDF2_ITERATIONS);
  return `${ALGORITHM}$${PBKDF2_ITERATIONS}$${toBase64(salt)}$${toBase64(hash)}`;
}

/** True only when `password` is the one `stored` was made from. A malformed stored value never matches. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== ALGORITHM) return false;
  const iterations = Number(parts[1]);
  const salt = fromBase64(parts[2]);
  const expected = fromBase64(parts[3]);
  if (!Number.isInteger(iterations) || iterations < 1 || !salt || !expected) return false;
  const actual = await derive(password, salt, iterations);
  return constantTimeEqual(actual, expected);
}

/**
 * A well-formed hash that no password matches in practice, used when the username is
 * wrong so a sign-in takes the same time either way and doesn't reveal which was wrong (9.2.1).
 */
export const UNMATCHABLE_HASH = `${ALGORITHM}$${PBKDF2_ITERATIONS}$${toBase64(new Uint8Array(SALT_BYTES))}$${toBase64(new Uint8Array(HASH_BITS / 8))}`;
