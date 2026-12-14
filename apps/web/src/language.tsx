// The language names are shown in (Vision Doc 8.3). Names are stored and typed in English;
// in Marathi each word is looked up once and remembered. Only names change language.
import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";

export type Language = "mr" | "en";
const KEY = "language";

// --- The words looked up so far, shared by every screen -------------------------------------

const spellings = new Map<string, string>();
const waiting = new Set<string>();
/** When a word couldn't be looked up, so it isn't asked for again straight away. */
const failed = new Map<string, number>();
const listeners = new Set<() => void>();
let version = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
let asking = false;

function changed() {
  version += 1;
  for (const listener of listeners) listener();
}

/** Collects the words one screen needs and asks for them together, 30 at a time. */
function want(word: string) {
  if (spellings.has(word) || waiting.has(word) || Date.now() - (failed.get(word) ?? 0) < 30_000) return;
  waiting.add(word);
  timer ??= setTimeout(ask, 20);
}

async function ask() {
  timer = undefined;
  if (asking) return;
  asking = true;
  while (waiting.size > 0) {
    const words = [...waiting].slice(0, 30);
    let found: Record<string, string> = {};
    try {
      const response = await fetch("/api/name-words", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ words }),
      });
      if (response.ok) found = (await response.json()) as Record<string, string>;
    } catch {
      // The English name stays on screen.
    }
    for (const word of words) {
      waiting.delete(word);
      const marathi = found[word];
      // A correction saved while this was on its way wins.
      if (marathi === undefined) failed.set(word, Date.now());
      else if (!spellings.has(word)) spellings.set(word, marathi);
    }
    changed();
  }
  asking = false;
}

export type SavedWord = { marathi: string; checked: boolean };

/** What is saved for a word and the other ways of spelling it, without saving a guess. */
export async function lookUpWord(word: string): Promise<{ saved: SavedWord | null; options: string[] }> {
  const response = await fetch(`/api/name-words/${encodeURIComponent(word)}`);
  return response.ok ? ((await response.json()) as { saved: SavedWord | null; options: string[] }) : { saved: null, options: [] };
}

export async function suggestSpellings(word: string): Promise<string[]> {
  return (await lookUpWord(word)).options;
}

export async function fetchSpellings(): Promise<{ word: string; marathi: string | null; checked: boolean }[]> {
  const response = await fetch("/api/name-words");
  if (!response.ok) throw new Error(`GET /api/name-words failed with ${response.status}`);
  return (await response.json()) as { word: string; marathi: string | null; checked: boolean }[];
}

/** Saves several words as checked; false when they weren't accepted. */
export async function saveSpellings(words: Record<string, string>): Promise<boolean> {
  const response = await fetch("/api/name-words", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ words }),
  });
  if (!response.ok) return false;
  for (const [word, marathi] of Object.entries(words)) spellings.set(word, marathi);
  changed();
  return true;
}

/** Saves a corrected word and shows it everywhere; false when it wasn't accepted. */
export async function saveSpelling(word: string, marathi: string): Promise<boolean> {
  const response = await fetch(`/api/name-words/${encodeURIComponent(word)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ marathi }),
  });
  if (!response.ok) return false;
  spellings.set(word, marathi.trim());
  changed();
  return true;
}

/** The words of a name that have a spelling of their own. */
export const wordsOf = (name: string) => name.split(/\s+/).filter((w) => /^[a-z][a-z'.-]*$/i.test(w));

// --- The chosen language --------------------------------------------------------------------

const LanguageContext = createContext<{ language: Language; choose: (language: Language) => void }>({
  language: "mr",
  choose: () => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  // 8.3: Marathi unless English was chosen on this device.
  const [language, setLanguage] = useState<Language>(() => (localStorage.getItem(KEY) === "en" ? "en" : "mr"));
  const choose = useCallback((next: Language) => {
    localStorage.setItem(KEY, next);
    setLanguage(next);
  }, []);
  const value = useMemo(() => ({ language, choose }), [language, choose]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);

/** How to show a name in the chosen language. A word not looked up yet shows in English. */
export function useShownName(): (name: string) => string {
  const { language } = useLanguage();
  const seen = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => version,
  );
  return useCallback(
    (name: string) => {
      if (language === "en") return name;
      const words = new Set(wordsOf(name));
      return name
        .split(" ")
        .map((part) => {
          if (!words.has(part)) return part;
          const word = part.toLowerCase();
          want(word);
          return spellings.get(word) ?? part;
        })
        .join(" ");
    },
    // "seen" changes when a spelling arrives, so what was built from the old ones is redone.
    [language, seen],
  );
}

export function LanguageSelect() {
  const { language, choose } = useLanguage();
  return (
    <select aria-label="Language" value={language} onChange={(e) => choose(e.target.value as Language)} className="input w-auto shrink-0">
      <option value="mr">मराठी</option>
      <option value="en">English</option>
    </select>
  );
}
