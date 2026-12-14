import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { fetchDetails, fetchPerson, NO_DATE, savePerson, type DateBoxes, type FieldError, type PersonFields, type Photo } from "./api.ts";
import { ConflictDialog } from "./ConflictDialog.tsx";
import { Logo } from "./Icons.tsx";
import { DateInput, Messages } from "./FormParts.tsx";
import { MarathiName, saveDraftSpellings } from "./MarathiName.tsx";
import { ParentField } from "./ParentField.tsx";
import { PhotoSection } from "./PhotoSection.tsx";
import { SpouseList } from "./SpouseList.tsx";

const EMPTY: PersonFields = {
  firstName: "",
  lastName: "",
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
  spouses: [],
  version: 0, // a new person has no stored version yet
};

type TextFieldName = "firstName" | "lastName" | "contactNumber" | "alternateContactNumber" | "homeAddress" | "mapLink" | "story";

export type SavedNotice = { id: string; storyShortened: boolean };

/**
 * The Add / Edit person form (§8.1), with the fields built so far, in §8.1 order:
 * First name*, Last name*, Gender* (Male / Female), Birth date, Alive / Deceased, Death date,
 * Contact number, Alternate contact number, Home address, Map location link, Story,
 * Father, Mother, Spouses; then "Save" and "Cancel". Photos arrive with a later unit.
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
  const [conflict, setConflict] = useState<PersonFields | null>(null);
  // 1.11.3: photos act on their own, so they are kept apart from the fields being edited.
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [profilePhotoId, setProfilePhotoId] = useState<string | null>(null);
  const reloadPhotos = useCallback(() => {
    if (id === null) return;
    void fetchDetails(id).then((person) => {
      if (!person) return;
      setPhotos(person.photos);
      setProfilePhotoId(person.profilePhotoId);
    });
  }, [id]);
  useEffect(reloadPhotos, [reloadPhotos]);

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

  async function send(toSave: PersonFields) {
    setBusy(true);
    setErrors([]);
    try {
      const result = await savePerson(id, toSave);
      if (result.ok) {
        await saveDraftSpellings();
        onSaved({ id: result.id, storyShortened: result.storyShortened });
      } else if ("conflict" in result) setConflict(result.conflict);
      else setErrors(result.errors);
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void send(fields);
  }

  /** 4.2 Overwrite: save the admin's changes over the newer version. */
  function overwrite() {
    if (!conflict) return;
    const mine = { ...fields, version: conflict.version };
    setFields(mine);
    setConflict(null);
    void send(mine);
  }

  /** 4.2 Discard: nothing is saved; the form now shows the newer version. */
  function discard() {
    if (!conflict) return;
    setFields(conflict);
    setConflict(null);
  }

  if (missing) return <p className="p-6 text-center text-ink-2">This person no longer exists.</p>;
  if (!loaded) return null;

  const messagesFor = (field: string | null) => errors.filter((e) => e.field === field).map((e) => e.message);
  const setText = (name: TextFieldName) => (value: string) => setFields((f) => ({ ...f, [name]: value }));
  const setDate = (name: "birthDate" | "deathDate") => (value: DateBoxes) => setFields((f) => ({ ...f, [name]: value }));
  // A child takes the father's last name: it fills an empty box, and on "Add person" keeps
  // following the father until the admin types something else there.
  const setFather = (father: PersonFields["father"]) =>
    setFields((f) => {
      const follows = f.lastName === "" || (id === null && f.lastName === f.father?.lastName);
      return { ...f, father, lastName: follows ? (father?.lastName ?? "") : f.lastName };
    });
  const setStatus = (status: PersonFields["status"]) =>
    setFields((f) => ({ ...f, status, deathDate: status === "ALIVE" ? NO_DATE : f.deathDate }));

  return (
    <main className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-surface px-4 py-3">
        <Logo />
        <h1 className="text-lg font-semibold">{id === null ? "Add person" : "Edit person"}</h1>
      </header>
      <form onSubmit={onSubmit} noValidate className="mx-auto flex max-w-2xl flex-col gap-4 px-4 pt-4">
        <Messages messages={messagesFor(null)} />

        <section className="card flex flex-col gap-4">
        <h2 className="card-title mb-0">Basics</h2>
        <div className="flex flex-col gap-1">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <TextInput label="First name" required value={fields.firstName} onChange={setText("firstName")} messages={messagesFor("firstName")} />
              <MarathiName english={fields.firstName} />
            </div>
            <div className="flex flex-col gap-2">
              <TextInput label="Last name" required value={fields.lastName} onChange={setText("lastName")} messages={messagesFor("lastName")} />
              <MarathiName english={fields.lastName} />
            </div>
          </div>
          <span className="hint">The middle name is added from the father, or from the husband for a married woman.</span>
        </div>

        <div>
          <span id="gender-label" className="label">
            Gender <span aria-hidden="true" className="text-danger">*</span>
          </span>
          <div role="radiogroup" aria-labelledby="gender-label" className="mt-1.5 flex flex-wrap gap-2">
            {(["MALE", "FEMALE"] as const).map((value) => (
              <label key={value} className="choice">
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
          <span id="status-label" className="label">Status</span>
          <div role="radiogroup" aria-labelledby="status-label" className="mt-1.5 flex flex-wrap gap-2">
            {(["ALIVE", "DECEASED"] as const).map((value) => (
              <label key={value} className="choice">
                <input type="radio" name="status" value={value} checked={fields.status === value} onChange={() => setStatus(value)} />
                {value === "ALIVE" ? "Alive" : "Deceased"}
              </label>
            ))}
          </div>
        </div>

        {fields.status === "DECEASED" && (
          <DateInput label="Death date" value={fields.deathDate} onChange={setDate("deathDate")} messages={messagesFor("deathDate")} />
        )}

        </section>

        <section className="card flex flex-col gap-4">
        <h2 className="card-title mb-0">Contact and story</h2>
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

        </section>

        <section className="card flex flex-col gap-4">
        <h2 className="card-title mb-0">Family</h2>
        <ParentField label="Father" value={fields.father} onChange={setFather} messages={messagesFor("father")} />
        <ParentField label="Mother" value={fields.mother} onChange={(mother) => setFields((f) => ({ ...f, mother }))} messages={messagesFor("mother")} />
        <SpouseList value={fields.spouses} onChange={(spouses) => setFields((f) => ({ ...f, spouses }))} messagesFor={messagesFor} />

        </section>

        {id !== null && (
          <PhotoSection personId={id} photos={photos} profilePhotoId={profilePhotoId} onChanged={reloadPhotos} />
        )}

        <div className="sticky bottom-3 z-20 mb-4 flex gap-2 rounded-2xl border border-line bg-surface/95 p-3 shadow-card backdrop-blur">
          <button type="submit" disabled={busy} className="btn btn-primary flex-1 sm:flex-none sm:min-w-32">
            Save
          </button>
          <button type="button" onClick={onCancel} className="btn">
            Cancel
          </button>
        </div>
      </form>
      {conflict && <ConflictDialog mine={fields} newer={conflict} busy={busy} onOverwrite={overwrite} onDiscard={discard} />}
    </main>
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
  const className = "input";
  return (
    <div className="flex flex-col gap-1">
      <label className="flex flex-col gap-1.5">
        <span className="label">
          {label}
          {required && <span aria-hidden="true" className="text-danger"> *</span>}
        </span>
        {multiline ? (
          <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={rows} className={className} />
        ) : (
          <input value={value} inputMode={inputMode} onChange={(e) => onChange(e.target.value)} className={className} />
        )}
      </label>
      {hint && <span className="hint self-end">{hint}</span>}
      <Messages messages={messages} />
    </div>
  );
}
