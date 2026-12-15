import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { searchPeople } from "./api.ts";
import { Avatar } from "./Avatar.tsx";
import { IconSearch } from "./Icons.tsx";
import { useShownName } from "./language.tsx";

/** 8.2: shown when nothing matches. */
const NO_PEOPLE = "No people found.";

/**
 * The search box in the top bar (§8.1, 8.2): any part of a name, any case, outer spaces
 * ignored, A–Z. Each result shows the avatar, the full name and the 6.2 line; choosing one
 * centers the view on that person (6.7.3). Every value is shown as plain text (1.9).
 */
export function SearchBox({
  onSelect,
  label = "Search people",
  phone = false,
}: {
  onSelect: (id: string) => void;
  label?: string;
  /** 8.5: the results open under the whole phone header, not just under the narrow box. */
  phone?: boolean;
}) {
  const [text, setText] = useState("");
  const shown = useShownName();
  const typed = text.trim();
  const found = useQuery({ queryKey: ["search", typed], queryFn: () => searchPeople(typed), enabled: typed !== "" });

  return (
    <div className={phone ? "w-full" : "relative w-full sm:max-w-md"}>
      {/* The icon sits in the box; the results below can still be as wide as the phone header. */}
      <div className={phone ? "relative" : "contents"}>
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-2">
          <IconSearch />
        </span>
        <input
          type="search"
          aria-label={label}
          placeholder={label}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setText("")}
          className="input pl-10"
        />
      </div>
      {typed !== "" && found.data && (
        <div
          className={`absolute top-full z-40 mt-2 overflow-auto rounded-xl border border-line bg-surface shadow-card ${
            phone ? "inset-x-2 max-h-[70dvh]" : "inset-x-0 max-h-80"
          }`}
        >
          {found.data.length === 0 ? (
            <p className="p-4 text-ink-2">{NO_PEOPLE}</p>
          ) : (
            <ul aria-label="Search results" className="divide-y divide-line">
              {found.data.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setText("");
                      onSelect(p.id);
                    }}
                    className="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-surface-2"
                  >
                    <Avatar gender={p.gender} size="h-9 w-9" profilePhotoId={p.profilePhotoId} />
                    <span data-testid="result-name" className="min-w-0 flex-1 break-words font-medium">
                      {shown(p.fullName)}
                    </span>
                    <span data-testid="result-line" className="chip">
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
