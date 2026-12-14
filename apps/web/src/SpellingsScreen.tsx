import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { IconArrowLeft } from "./Icons.tsx";
import { fetchSpellings, saveSpellings, useShownName } from "./language.tsx";

const MARATHI = /^[\u0900-\u097F\u200C\u200D .'-]+$/;
const titled = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** "Check spellings" (8.3): every name word not yet checked, to correct and confirm together. */
export function SpellingsScreen({ onBack }: { onBack: () => void }) {
  const found = useQuery({ queryKey: ["spellings"], queryFn: fetchSpellings, gcTime: 0, refetchOnWindowFocus: false });
  const shown = useShownName();
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const unchecked = found.data?.filter((w) => !w.checked) ?? [];

  /** What the box holds: what was typed, else the saved guess, else one arriving now. */
  function valueOf(word: string, saved: string | null): string {
    const guess = saved ?? shown(word);
    return edits[word] ?? (MARATHI.test(guess) ? guess : "");
  }

  async function saveAll() {
    setBusy(true);
    setFailed(false);
    const ready = unchecked.map((w) => [w.word, valueOf(w.word, w.marathi).trim()] as const).filter(([, m]) => MARATHI.test(m));
    let saved = true;
    for (let i = 0; i < ready.length; i += 100) saved = (await saveSpellings(Object.fromEntries(ready.slice(i, i + 100)))) && saved;
    setFailed(!saved);
    await found.refetch();
    setEdits({});
    setBusy(false);
  }

  return (
    <main className="min-h-dvh bg-bg">
      <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-6">
        <div>
          <button type="button" onClick={onBack} className="btn btn-quiet -ml-3">
            <IconArrowLeft />
            Back to tree
          </button>
        </div>
        <section className="card flex flex-col gap-3">
          <h1 className="text-2xl font-semibold">Check spellings</h1>
          {found.data && unchecked.length === 0 && <p className="text-ink-2">Every spelling has been checked.</p>}
          {unchecked.length > 0 && (
            <>
              <p className="text-sm text-ink-2">
                {unchecked.length} to check. Correct the wrong ones, then save: everything in a box is marked as checked.
              </p>
              <ul aria-label="Spellings to check" className="divide-y divide-line">
                {unchecked.map((w) => (
                  <li key={w.word} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-center gap-3 py-2">
                    <span className="break-words">{titled(w.word)}</span>
                    <input
                      aria-label={`${titled(w.word)} in Marathi`}
                      lang="mr"
                      value={valueOf(w.word, w.marathi)}
                      onChange={(e) => setEdits((all) => ({ ...all, [w.word]: e.target.value }))}
                      className="input"
                    />
                  </li>
                ))}
              </ul>
              {failed && <p className="error-text">Some spellings couldn't be saved.</p>}
              <button type="button" onClick={saveAll} disabled={busy} className="btn btn-primary self-start">
                Save all as checked
              </button>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
