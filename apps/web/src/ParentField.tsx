import { useEffect, useState } from "react";
import { NO_DATE, searchPeople, type ParentChoice, type PersonSummary } from "./api.ts";
import { Avatar } from "./Avatar.tsx";
import { DateInput } from "./FormParts.tsx";
import { IconX } from "./Icons.tsx";
import { useShownName } from "./language.tsx";
import { MarathiName } from "./MarathiName.tsx";

/**
 * The Father or Mother part of the Add / Edit form (§8.1, 3.1).
 *
 * What shows, and when:
 * - a parent is set (existing, 3.1): their name and "Remove" (3.3, 3.5: no confirmation)
 * - a new parent is being created (3.1): their name and gender boxes, and "Remove"
 * - no parent (unknown, 2.1): a search box (3.7, following 8.2) and "Create a new person".
 *   Results show only once something is typed; "No people found." when nothing matches (8.2).
 *   Picking a result sets the parent; the rules (2.7–2.9) are checked when the form is saved.
 * Each §4 message for this parent shows under it (§8.1).
 *
 * UOW-14 adds the 6.2 line and the photo or avatar to each result (3.7).
 */
export function ParentField(props: {
  label: "Father" | "Mother";
  value: ParentChoice;
  onChange: (value: ParentChoice) => void;
  messages: string[];
}) {
  const { label, value, onChange, messages } = props;
  const id = label.toLowerCase();
  const shown = useShownName();
  return (
    <fieldset className="rounded-xl border border-line p-3">
      <legend className="label px-1">{label}</legend>
      <div className="mt-1 flex flex-col gap-2">
        {value?.kind === "existing" && (
          <div className="flex items-center gap-3 rounded-lg bg-brand-soft py-1 pl-3 pr-1">
            <span className="flex-1 font-medium break-words">{shown(value.fullName)}</span>
            <RemoveButton onClick={() => onChange(null)} />
          </div>
        )}
        {value?.kind === "new" && <NewPerson id={id} value={value} onChange={onChange} />}
        {value === null && <Picker onPick={(p) => onChange({ kind: "existing", id: p.id, fullName: p.fullName, lastName: p.lastName })} onCreate={() => onChange({ kind: "new", firstName: "", lastName: "", gender: null, birthDate: NO_DATE })} />}
      </div>
      {messages.length > 0 && (
        <div className="error-text mt-2">
          {messages.map((m) => (
            <p key={m}>{m}</p>
          ))}
        </div>
      )}
    </fieldset>
  );
}

export function RemoveButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="btn btn-small btn-quiet">
      <IconX size={16} />
      Remove
    </button>
  );
}

export function NewPerson(props: {
  id: string;
  value: Extract<ParentChoice, { kind: "new" }>;
  onChange: (value: ParentChoice) => void;
  removable?: boolean;
}) {
  const { id, value, onChange, removable = true } = props;
  return (
    <div className="flex flex-col gap-3 rounded-lg bg-surface-2 p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {(
          [
            ["firstName", "New person's first name"],
            ["lastName", "New person's last name"],
          ] as const
        ).map(([field, label]) => (
          <div key={field} className="flex flex-col gap-2">
            <label className="flex flex-col gap-1.5">
              <span className="label">{label}</span>
              <input value={value[field]} onChange={(e) => onChange({ ...value, [field]: e.target.value })} className="input" />
            </label>
            <MarathiName english={value[field]} />
          </div>
        ))}
      </div>
      <div>
        <span id={`${id}-new-gender`} className="label">New person's gender</span>
        <div role="radiogroup" aria-labelledby={`${id}-new-gender`} className="mt-1 flex gap-4">
          {(["MALE", "FEMALE"] as const).map((gender) => (
            <label key={gender} className="choice">
              <input
                type="radio"
                name={`${id}-new-gender`}
                checked={value.gender === gender}
                onChange={() => onChange({ ...value, gender })}
              />
              {gender === "MALE" ? "Male" : "Female"}
            </label>
          ))}
        </div>
      </div>
      {/* Optional (AC-ft-178): §11 sends a new relative as {fullName, gender}; a birth date is
          added so the 2.8 / 2.9 rules can check them before they're created. */}
      <DateInput
        label="New person's birth date"
        value={value.birthDate}
        onChange={(birthDate) => onChange({ ...value, birthDate })}
        messages={[]}
      />
      {removable && (
        <div>
          <RemoveButton onClick={() => onChange(null)} />
        </div>
      )}
    </div>
  );
}

export function Picker({ onPick, onCreate }: { onPick: (person: PersonSummary) => void; onCreate: () => void }) {
  const [text, setText] = useState("");
  const [results, setResults] = useState<PersonSummary[] | null>(null);
  const shown = useShownName();

  useEffect(() => {
    if (text.trim() === "") {
      setResults(null);
      return;
    }
    let current = true;
    const timer = setTimeout(() => {
      searchPeople(text).then((found) => {
        if (current) setResults(found);
      });
    }, 150);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [text]);

  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1.5">
        <span className="label">Search for a person</span>
        <input value={text} onChange={(e) => setText(e.target.value)} className="input" />
      </label>
      {results !== null && results.length === 0 && <p className="text-ink-2">No people found.</p>}
      {results !== null && results.length > 0 && (
        <ul aria-label="People found" className="flex flex-col gap-1">
          {results.map((person) => (
            <li key={person.id}>
              {/* 3.7: the name, the 6.2 line and the avatar, so people with the same name can be told apart */}
              <button type="button" onClick={() => onPick(person)} className="btn w-full justify-start gap-3 text-left">
                <Avatar gender={person.gender} size="h-8 w-8" decorative profilePhotoId={person.profilePhotoId} />
                <span className="min-w-0 flex-1 break-words">{shown(person.fullName)}</span>
                <span data-testid="picker-line" className="chip">
                  {person.nodeLine}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div>
        <button type="button" onClick={onCreate} className="btn btn-small">
          Create a new person
        </button>
      </div>
    </div>
  );
}
