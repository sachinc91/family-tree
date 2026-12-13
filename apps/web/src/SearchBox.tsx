import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { searchPeople } from "./api.ts";
import { Avatar } from "./Avatar.tsx";

/** 8.2: shown when nothing matches. */
const NO_PEOPLE = "No people found.";

/**
 * The search box in the top bar (§8.1, 8.2): any part of a name, any case, outer spaces
 * ignored, A–Z. Each result shows the avatar, the full name and the 6.2 line; choosing one
 * centers the view on that person (6.7.3). Every value is shown as plain text (1.9).
 */
export function SearchBox({ onSelect }: { onSelect: (id: string) => void }) {
  const [text, setText] = useState("");
  const typed = text.trim();
  const found = useQuery({ queryKey: ["search", typed], queryFn: () => searchPeople(typed), enabled: typed !== "" });

  return (
    <div className="relative mr-auto min-w-0 flex-1 sm:max-w-sm">
      <input
        type="search"
        aria-label="Search people"
        placeholder="Search people"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="min-h-11 w-full rounded border px-3"
      />
      {typed !== "" && found.data && (
        <div className="absolute inset-x-0 top-full z-20 max-h-80 overflow-auto rounded border bg-white shadow">
          {found.data.length === 0 ? (
            <p className="p-3">{NO_PEOPLE}</p>
          ) : (
            <ul aria-label="Search results">
              {found.data.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setText("");
                      onSelect(p.id);
                    }}
                    className="flex min-h-11 w-full items-center gap-2 p-2 text-left"
                  >
                    <Avatar gender={p.gender} size="h-8 w-8" />
                    <span data-testid="result-name" className="break-words">
                      {p.fullName}
                    </span>
                    <span data-testid="result-line" className="ml-auto text-sm text-gray-600">
                      {p.nodeLine}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
