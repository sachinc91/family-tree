// The Marathi spelling boxes under an English name in the Add / Edit form (8.3). Each box
// starts with the saved spelling, or the converter's guess; saving the person saves what the
// boxes hold and marks it checked. They show only while Marathi is the chosen language.
import { useEffect, useId, useState } from "react";
import { lookUpWord, saveSpellings, useLanguage, wordsOf } from "./language.tsx";

/** What the boxes on screen hold, by box, so that saving the person can save them. */
const drafts = new Map<string, { word: string; marathi: string }>();

/** Called after the person is saved. A spelling that can't be saved never undoes that. */
export async function saveDraftSpellings() {
  const words = Object.fromEntries([...drafts.values()].filter((d) => d.marathi.trim() !== "").map((d) => [d.word, d.marathi.trim()]));
  if (Object.keys(words).length > 0) await saveSpellings(words).catch(() => false);
}

export function MarathiName({ english }: { english: string }) {
  const { language } = useLanguage();
  if (language !== "mr") return null;
  const words = [...new Set(wordsOf(english.trim()).map((w) => w.toLowerCase()))];
  return words.map((word) => <MarathiWord key={word} word={word} />);
}

function MarathiWord({ word }: { word: string }) {
  const id = useId();
  const [marathi, setMarathi] = useState<string | null>(null); // null until looked up or typed
  const [options, setOptions] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const label = word.charAt(0).toUpperCase() + word.slice(1);

  useEffect(() => {
    let current = true;
    // A pause first, so that half-typed names aren't sent to the converter.
    const timer = setTimeout(() => {
      void lookUpWord(word).then(({ saved, options }) => {
        if (!current) return;
        setOptions(options);
        setChecked(saved?.checked ?? false);
        setMarathi((typed) => typed ?? saved?.marathi ?? options[0] ?? null);
      });
    }, 600);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [word]);

  useEffect(() => {
    drafts.set(id, { word, marathi: marathi ?? "" });
    return () => void drafts.delete(id);
  }, [id, word, marathi]);

  const others = options.filter((o) => o !== marathi);
  return (
    <div className="flex flex-col gap-1.5 rounded-lg bg-surface-2 p-2">
      <label className="flex items-center gap-2">
        <span className="text-sm text-ink-2">{label} in Marathi</span>
        {checked && <span className="chip">checked</span>}
      </label>
      <input aria-label={`${label} in Marathi`} lang="mr" value={marathi ?? ""} onChange={(e) => setMarathi(e.target.value)} className="input" />
      {others.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {others.map((option) => (
            <button key={option} type="button" onClick={() => setMarathi(option)} className="btn btn-small">
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
