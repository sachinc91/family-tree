import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { fetchPerson, NO_DATE, savePerson, type DateBoxes, type FieldError, type PersonFields } from "./api.ts";
import { ParentField } from "./ParentField.tsx";

const EMPTY: PersonFields = {
  fullName: "",
  gender: null,
  birthDate: NO_DATE,
  status: "ALIVE", // 1.6: alive unless the admin says otherwise
  deathDate: NO_DATE,
  contactNumber: "",
  alternateContactNumber: "",
  homeAddress: "",
  mapLink: "",
  story: "",
  father: null,
  mother: null,
};

type TextFieldName = "fullName" | "contactNumber" | "alternateContactNumber" | "homeAddress" | "mapLink" | "story";

export type SavedNotice = { storyShortened: boolean };

/**
 * The Add / Edit person form (§8.1), with the fields built so far, in §8.1 order:
 * Full name*, Gender* (Male / Female), Birth date, Alive / Deceased, Death date,
 * Contact number, Alternate contact number, Home address, Map location link, Story,
 * Father, Mother; then "Save" and "Cancel". Spouses and photos arrive with later units.
 *
 * Death date shows only while the status is Deceased (1.6.2, §8.1). Switching to Alive
 * empties it, so it can't be saved (1.6.2: cleared automatically).
 *
 * Messages (§8.1 states): after a refused save, each message shows under its field, and
 * messages not tied to a field show at the top; all of them at once (2.10). They show only
 * after a save was refused, and clear on the next save. A refused save keeps everything
 * typed on the form (1.1.5). Every value is shown as plain text (1.9).
 */
export function PersonForm({
  id,
  onSaved,
  onCancel,
}: {
  id: string | null;
  onSaved: (notice: SavedNotice) => void;
  onCancel: () => void;
}) {
  const [fields, setFields] = useState<PersonFields>(EMPTY);
  const [loaded, setLoaded] = useState(id === null);
  const [missing, setMissing] = useState(false);
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (id === null) return;
    let current = true;
    fetchPerson(id).then((person) => {
      if (!current) return;
      if (person) setFields(person);
      else setMissing(true);
      setLoaded(true);
    });
    return () => {
      current = false;
    };
  }, [id]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setErrors([]);
    try {
      const result = await savePerson(id, fields);
      if (result.ok) onSaved({ storyShortened: result.storyShortened });
      else setErrors(result.errors);
    } finally {
      setBusy(false);
    }
  }

  if (missing) return <p className="p-4">This person no longer exists.</p>;
  if (!loaded) return null;

  const messagesFor = (field: string | null) => errors.filter((e) => e.field === field).map((e) => e.message);
  const setText = (name: TextFieldName) => (value: string) => setFields((f) => ({ ...f, [name]: value }));
  const setDate = (name: "birthDate" | "deathDate") => (value: DateBoxes) => setFields((f) => ({ ...f, [name]: value }));
  const setStatus = (status: PersonFields["status"]) =>
    setFields((f) => ({ ...f, status, deathDate: status === "ALIVE" ? NO_DATE : f.deathDate }));

  return (
    <main className="mx-auto max-w-xl p-4">
      <h1 className="mb-4 text-xl">{id === null ? "Add person" : "Edit person"}</h1>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Messages messages={messagesFor(null)} />

        <TextInput label="Full name" required value={fields.fullName} onChange={setText("fullName")} messages={messagesFor("fullName")} />

        <div>
          <span id="gender-label">
            Gender <span aria-hidden="true">*</span>
          </span>
          <div role="radiogroup" aria-labelledby="gender-label" className="mt-1 flex gap-4">
            {(["MALE", "FEMALE"] as const).map((value) => (
              <label key={value} className="flex min-h-11 items-center gap-2">
                <input
                  type="radio"
                  name="gender"
                  value={value}
                  checked={fields.gender === value}
                  onChange={() => setFields((f) => ({ ...f, gender: value }))}
                />
                {value === "MALE" ? "Male" : "Female"}
              </label>
            ))}
          </div>
          <Messages messages={messagesFor("gender")} />
        </div>

        <DateInput label="Birth date" value={fields.birthDate} onChange={setDate("birthDate")} messages={messagesFor("birthDate")} />

        <div>
          <span id="status-label">Status</span>
          <div role="radiogroup" aria-labelledby="status-label" className="mt-1 flex gap-4">
            {(["ALIVE", "DECEASED"] as const).map((value) => (
              <label key={value} className="flex min-h-11 items-center gap-2">
                <input type="radio" name="status" value={value} checked={fields.status === value} onChange={() => setStatus(value)} />
                {value === "ALIVE" ? "Alive" : "Deceased"}
              </label>
            ))}
          </div>
        </div>

        {fields.status === "DECEASED" && (
          <DateInput label="Death date" value={fields.deathDate} onChange={setDate("deathDate")} messages={messagesFor("deathDate")} />
        )}

        <TextInput label="Contact number" inputMode="tel" value={fields.contactNumber} onChange={setText("contactNumber")} messages={messagesFor("contactNumber")} />
        <TextInput label="Alternate contact number" inputMode="tel" value={fields.alternateContactNumber} onChange={setText("alternateContactNumber")} messages={messagesFor("alternateContactNumber")} />
        <TextInput label="Home address" multiline value={fields.homeAddress} onChange={setText("homeAddress")} messages={messagesFor("homeAddress")} />
        <TextInput label="Map location link" inputMode="url" value={fields.mapLink} onChange={setText("mapLink")} messages={messagesFor("mapLink")} />
        <TextInput
          label="Story"
          multiline
          rows={6}
          value={fields.story}
          onChange={setText("story")}
          messages={messagesFor("story")}
          hint={`${fields.story.length.toLocaleString("en-US")} / 2,000`}
        />

        <ParentField label="Father" value={fields.father} onChange={(father) => setFields((f) => ({ ...f, father }))} messages={messagesFor("father")} />
        <ParentField label="Mother" value={fields.mother} onChange={(mother) => setFields((f) => ({ ...f, mother }))} messages={messagesFor("mother")} />

        <div className="flex gap-2">
          <button type="submit" disabled={busy} className="min-h-11 rounded border px-3">
            Save
          </button>
          <button type="button" onClick={onCancel} className="min-h-11 rounded border px-3">
            Cancel
          </button>
        </div>
      </form>
    </main>
  );
}

function Messages({ messages }: { messages: string[] }) {
  if (messages.length === 0) return null;
  return (
    <div className="text-red-700">
      {messages.map((message) => (
        <p key={message}>{message}</p>
      ))}
    </div>
  );
}

function TextInput(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  messages: string[];
  required?: boolean;
  multiline?: boolean;
  rows?: number;
  hint?: string;
  inputMode?: "tel" | "url";
}): ReactNode {
  const { label, value, onChange, messages, required, multiline, rows = 3, hint, inputMode } = props;
  const className = "min-h-11 rounded border px-3 py-2";
  return (
    <div className="flex flex-col gap-1">
      <label className="flex flex-col gap-1">
        <span>
          {label}
          {required && <span aria-hidden="true"> *</span>}
        </span>
        {multiline ? (
          <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={rows} className={className} />
        ) : (
          <input value={value} inputMode={inputMode} onChange={(e) => onChange(e.target.value)} className={className} />
        )}
      </label>
      {hint && <span className="text-sm text-gray-600">{hint}</span>}
      <Messages messages={messages} />
    </div>
  );
}

/** §8.3: a date is three boxes, day, month and year; the year alone may be filled (1.4). */
function DateInput(props: { label: string; value: DateBoxes; onChange: (value: DateBoxes) => void; messages: string[] }) {
  const { label, value, onChange, messages } = props;
  const box = (part: keyof DateBoxes, name: string, width: string) => (
    <label className="flex flex-col gap-1">
      <span className="text-sm">{name}</span>
      <input
        inputMode="numeric"
        value={value[part]}
        onChange={(e) => onChange({ ...value, [part]: e.target.value })}
        className={`min-h-11 rounded border px-3 ${width}`}
      />
    </label>
  );
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="mt-1 flex gap-2">
        {box("day", "Day", "w-16")}
        {box("month", "Month", "w-16")}
        {box("year", "Year", "w-24")}
      </div>
      <Messages messages={messages} />
    </fieldset>
  );
}
