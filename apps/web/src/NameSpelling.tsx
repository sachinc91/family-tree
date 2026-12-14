import { useState } from "react";
import { saveSpelling, suggestSpellings, useShownName, wordsOf } from "./language.tsx";

/** On a person's record: each word of their name in Marathi, with a way to correct it (8.3). */
export function NameSpelling({ name }: { name: string }) {
  return (
    <section className="card">
      <h2 className="card-title">Marathi spelling</h2>
      <p className="text-sm text-ink-2">A change applies to everyone who has that word in their name.</p>
      <ul aria-label="Marathi spelling" className="divide-y divide-line">
        {[...new Set(wordsOf(name))].map((word) => (
          <Word key={word} word={word} />
        ))}
      </ul>
    </section>
  );
}

function Word({ word }: { word: string }) {
  const shown = useShownName();
  const marathi = shown(word);
  const [text, setText] = useState<string | null>(null); // null while not being changed
  const [options, setOptions] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  function change() {
    setText(marathi === word ? "" : marathi);
    setMessage(null);
    void suggestSpellings(word.toLowerCase()).then(setOptions);
  }

  async function save(value: string) {
    if (await saveSpelling(word.toLowerCase(), value)) setText(null);
    else setMessage("Type the name in Marathi.");
  }

  return (
    <li className="flex flex-col gap-2 py-2">
      <div className="flex min-h-11 items-center gap-3">
        <span className="text-ink-2">{word}</span>
        <span className="flex-1 font-medium break-words">{marathi}</span>
        {text === null && (
          <button type="button" onClick={change} aria-label={`Change ${word}`} className="btn btn-small">
            Change
          </button>
        )}
      </div>
      {text !== null && (
        <div className="flex flex-col gap-2">
          {options.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {options.map((option) => (
                <button key={option} type="button" onClick={() => void save(option)} className="btn btn-small">
                  {option}
                </button>
              ))}
            </div>
          )}
          <input aria-label={`${word} in Marathi`} lang="mr" value={text} onChange={(e) => setText(e.target.value)} className="input" />
          <div className="flex gap-2">
            <button type="button" onClick={() => void save(text)} className="btn btn-primary btn-small">
              Save
            </button>
            <button type="button" onClick={() => setText(null)} className="btn btn-small">
              Cancel
            </button>
          </div>
          {message && <p className="error-text">{message}</p>}
        </div>
      )}
    </li>
  );
}
