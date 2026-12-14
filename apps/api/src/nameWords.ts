// Names are typed in English and can be shown in Marathi (Vision Doc 8.3). Each word of a
// name ("Sachin", "Mehta") has one saved Marathi spelling, so a correction reaches everyone
// who has that word. A new word is guessed by Google's typing service; only the word is sent.
import { inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type { Context } from "hono";
import { nameWords } from "./db/schema.ts";
import type { AppEnv } from "./env.ts";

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

/** GET /api/name-words/{word}: other spellings to pick from when correcting one. */
export async function suggestNameWord(c: Context<AppEnv>) {
  const word = c.req.param("word")!.toLowerCase();
  return c.json({ options: ENGLISH_WORD.test(word) ? await guesses(word) : [] });
}

/** PUT /api/name-words/{word} {marathi}: the admin's own spelling. */
export async function saveNameWord(c: Context<AppEnv>) {
  const english = c.req.param("word")!.toLowerCase();
  const body = (await c.req.json().catch(() => null)) as { marathi?: unknown } | null;
  const marathi = typeof body?.marathi === "string" ? body.marathi.trim() : "";
  if (!ENGLISH_WORD.test(english) || !MARATHI_TEXT.test(marathi)) return c.json({ message: "Type the name in Marathi." }, 422);
  await drizzle(c.env.DB)
    .insert(nameWords)
    .values({ english, marathi })
    .onConflictDoUpdate({ target: nameWords.english, set: { marathi, updatedAt: new Date().toISOString() } });
  return c.body(null, 204);
}
