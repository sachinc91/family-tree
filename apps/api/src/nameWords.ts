// Names are typed in English and can be shown in Marathi (Vision Doc 8.3). Each word of a
// name ("Sachin", "Mehta") has one saved Marathi spelling, so a correction reaches everyone
// who has that word. A new word is guessed by Google's typing service; only the word is sent.
import { eq, inArray, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type { Context } from "hono";
import { nameWords, people } from "./db/schema.ts";
import type { AppEnv, Db } from "./env.ts";

/** The most words one request may ask for, which also keeps within the Worker's limits. */
const MOST_WORDS = 30;
const ENGLISH_WORD = /^[a-z][a-z'.-]{0,59}$/;
const MARATHI_TEXT = /^[\u0900-\u097F\u200C\u200D .'-]{1,100}$/;

/** Spellings to choose from, best first; none when the service can't be reached. */
async function guesses(word: string): Promise<string[]> {
  const url = `https://inputtools.google.com/request?itc=mr-t-i0-und&num=5&text=${encodeURIComponent(word)}`;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
    const body = (await response.json()) as [string, [string, string[]][]];
    if (body[0] !== "SUCCESS") return [];
    return (body[1][0]?.[1] ?? []).filter((g) => MARATHI_TEXT.test(g));
  } catch {
    return [];
  }
}

/** POST /api/name-words {words}: the Marathi for each. A word that can't be guessed is left out. */
export async function findNameWords(c: Context<AppEnv>) {
  const body = (await c.req.json().catch(() => null)) as { words?: unknown } | null;
  const sent = Array.isArray(body?.words) ? body.words : [];
  const words = [...new Set(sent.filter((w): w is string => typeof w === "string").map((w) => w.toLowerCase()))]
    .filter((w) => ENGLISH_WORD.test(w))
    .slice(0, MOST_WORDS);
  if (words.length === 0) return c.json({});

  const db = drizzle(c.env.DB);
  const saved = await db.select().from(nameWords).where(inArray(nameWords.english, words));
  const found: Record<string, string> = Object.fromEntries(saved.map((r) => [r.english, r.marathi]));
  const added = await Promise.all(
    words.filter((w) => !(w in found)).map(async (english) => ({ english, marathi: (await guesses(english))[0] })),
  );
  const rows = added.filter((r): r is { english: string; marathi: string } => r.marathi !== undefined);
  // "Do nothing": a correction saved a moment ago must not be replaced by a guess.
  if (rows.length > 0) await db.insert(nameWords).values(rows).onConflictDoNothing();
  for (const r of rows) found[r.english] = r.marathi;
  return c.json(found);
}

/** GET /api/name-words: every word in the names on the tree, with how it is spelled so far. */
export async function listNameWords(c: Context<AppEnv>) {
  const db = drizzle(c.env.DB);
  const names = await db.select({ fullName: people.fullName }).from(people).where(isNull(people.deletedAt));
  const words = new Set(names.flatMap((n) => n.fullName.toLowerCase().split(/\s+/)).filter((w) => ENGLISH_WORD.test(w)));
  const saved = new Map((await db.select().from(nameWords)).map((r) => [r.english, r]));
  return c.json(
    [...words].sort().map((word) => ({ word, marathi: saved.get(word)?.marathi ?? null, checked: saved.get(word)?.checked === 1 })),
  );
}

/** GET /api/name-words/{word}: what is saved for one word, and other spellings to pick from. */
export async function suggestNameWord(c: Context<AppEnv>) {
  const word = c.req.param("word")!.toLowerCase();
  if (!ENGLISH_WORD.test(word)) return c.json({ saved: null, options: [] });
  const [row] = await drizzle(c.env.DB).select().from(nameWords).where(eq(nameWords.english, word)).limit(1);
  const saved = row ? { marathi: row.marathi, checked: row.checked === 1 } : null;
  return c.json({ saved, options: await guesses(word) });
}

/** The admin's own spelling, which is by that a checked one. */
function upsert(db: Db, english: string, marathi: string) {
  return db
    .insert(nameWords)
    .values({ english, marathi, checked: 1 })
    .onConflictDoUpdate({ target: nameWords.english, set: { marathi, checked: 1, updatedAt: new Date().toISOString() } });
}

const spellingOf = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** PUT /api/name-words/{word} {marathi}: one corrected word. */
export async function saveNameWord(c: Context<AppEnv>) {
  const english = c.req.param("word")!.toLowerCase();
  const body = (await c.req.json().catch(() => null)) as { marathi?: unknown } | null;
  const marathi = spellingOf(body?.marathi);
  if (!ENGLISH_WORD.test(english) || !MARATHI_TEXT.test(marathi)) return c.json({ message: "Type the name in Marathi." }, 422);
  await upsert(drizzle(c.env.DB), english, marathi);
  return c.body(null, 204);
}

/** PUT /api/name-words {words: {english: marathi}}: several at once, all or none. */
export async function saveNameWords(c: Context<AppEnv>) {
  const body = (await c.req.json().catch(() => null)) as { words?: Record<string, unknown> } | null;
  const entries = Object.entries(body?.words ?? {}).map(([english, marathi]) => [english.toLowerCase(), spellingOf(marathi)] as const);
  if (entries.length > 100 || !entries.every(([english, marathi]) => ENGLISH_WORD.test(english) && MARATHI_TEXT.test(marathi)))
    return c.json({ message: "Type the name in Marathi." }, 422);
  const db = drizzle(c.env.DB);
  const [first, ...rest] = entries.map(([english, marathi]) => upsert(db, english, marathi));
  if (first) await db.batch([first, ...rest]);
  return c.body(null, 204);
}
