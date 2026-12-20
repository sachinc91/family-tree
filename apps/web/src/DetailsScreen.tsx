import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AddFamilyDialog } from "./AddFamilyDialog.tsx";
import { deletePerson, fetchDetails, formatDate, type PersonDetails } from "./api.ts";
import { Avatar } from "./Avatar.tsx";
import { ConfirmDialog } from "./ConfirmDialog.tsx";
import { IconArrowLeft, IconRelation, IconUserPlus } from "./Icons.tsx";
import { LanguageSelect, useLanguage, useShownName } from "./language.tsx";
import { NameSpelling } from "./NameSpelling.tsx";
import { PhotoGallery } from "./PhotoSection.tsx";
import { PhotoViewer } from "./PhotoViewer.tsx";
import { useIsPhone } from "./usePhone.ts";

/** A web link is made clickable only when it really is http or https (1.5.3, 1.9). */
export const isWebLink = (value: string) => /^https?:\/\//i.test(value);

/** The fields to show, in §8.1 order. A field with nothing in it is left out, not shown blank (§8.1). */
export function fieldsOf(person: PersonDetails): { label: string; value: string; link?: boolean; long?: boolean }[] {
  const rows = [
    { label: "Gender", value: person.gender === "MALE" ? "Male" : "Female" },
    { label: "Birth date", value: formatDate(person.birthDate) },
    { label: "Status", value: person.status === "DECEASED" ? "Deceased" : "Alive" },
    { label: "Death date", value: person.status === "DECEASED" ? formatDate(person.deathDate) : "" },
    { label: "Contact number", value: person.contactNumber },
    { label: "Alternate contact number", value: person.alternateContactNumber },
    { label: "Home address", value: person.homeAddress, long: true },
    { label: "Map location link", value: person.mapLink, link: true },
    { label: "Story", value: person.story, long: true },
  ];
  return rows.filter((r) => Boolean(r.value)); // empty fields arrive as null or ""
}

/**
 * The person's full record, opened by "View details" (6.4): every filled field (6.5) and the
 * labeled relatives (6.6), in the order 6.6.5 gives, and Edit and Delete (5.2.1), plus the
 * photo gallery (8.4); photo actions arrive with UOW-18. Every value is shown as plain text (1.9); the map link opens in a new tab.
 */
export function DetailsScreen(props: {
  id: string;
  onEdit: () => void;
  onBack: () => void;
  onOpenRelative: (id: string) => void;
  onDeleted: () => void;
  /** 6.8: opens "How are we related?" with the admin's own record and this person. Absent on the own record. */
  onFindRelation?: () => void;
}) {
  const { id, onEdit, onBack, onOpenRelative, onDeleted, onFindRelation } = props;
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  // 5.2.3: the security question in the delete confirmation.
  const [answer, setAnswer] = useState("");
  const [wrong, setWrong] = useState<string | null>(null);
  const found = useQuery({ queryKey: ["details", id], queryFn: () => fetchDetails(id) });
  const shown = useShownName();
  const { language } = useLanguage();
  const phone = useIsPhone();
  const [photoAt, setPhotoAt] = useState<number | null>(null);
  /** "Add family": the dialog, and what the last save added. */
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  if (found.data === undefined) return null;
  const person = found.data;
  if (person === null) return <p className="p-6 text-center text-ink-2">This person no longer exists.</p>;
  const fields = fieldsOf(person);
  const name = shown(person.fullName);

  return (
    <main className="min-h-dvh bg-bg">
      <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-6">
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={onBack} className="btn btn-quiet -ml-3">
            <IconArrowLeft />
            Back to tree
          </button>
          <LanguageSelect />
        </div>

        <section className="card flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
          <Avatar gender={person.gender} size="h-20 w-20" profilePhotoId={person.profilePhotoId} />
          <h1 className="flex-1 text-2xl font-semibold break-words">{name}</h1>
          <div className="flex flex-wrap justify-center gap-2">
            {onFindRelation && (
              <button type="button" onClick={onFindRelation} className="btn">
                <IconRelation />
                How are we related?
              </button>
            )}
            <button type="button" onClick={() => {
                setAdded(null);
                setAdding(true);
              }} className="btn">
              <IconUserPlus />
              Add family
            </button>
            <button type="button" onClick={onEdit} className="btn btn-primary">
              Edit
            </button>
            <button type="button" onClick={() => {
                setAnswer("");
                setWrong(null);
                setConfirming(true);
              }} className="btn btn-danger">
              Delete
            </button>
          </div>
        </section>
        {added && (
          <p role="status" className="rounded-lg bg-brand-soft px-3 py-2">
            {added}
          </p>
        )}

        <section className="card">
          <h2 className="card-title">Details</h2>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-[11rem_1fr]">
            {fields.map((f) => (
              <div key={f.label} className="contents">
                <dt className="label text-ink-2">{f.label}</dt>
                <dd className={f.long ? "break-words whitespace-pre-wrap" : "break-words"}>
                  {f.link && isWebLink(f.value) ? (
                    <a href={f.value} target="_blank" rel="noopener noreferrer" className="font-medium text-brand underline underline-offset-2">
                      {f.value}
                    </a>
                  ) : (
                    f.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {person.photos.length > 0 && (
          <section className="card">
            <h2 className="card-title">Photos</h2>
            <PhotoGallery
              personId={person.id}
              photos={person.photos}
              profilePhotoId={person.profilePhotoId}
              onChanged={() => void found.refetch()}
              onOpen={phone ? setPhotoAt : undefined}
            />
            {photoAt !== null && <PhotoViewer photos={person.photos} start={photoAt} onClose={() => setPhotoAt(null)} />}
          </section>
        )}

        {person.relatives.length > 0 && (
          <section className="card">
            <h2 className="card-title">Relatives</h2>
            <ul aria-label="Relatives" className="divide-y divide-line">
              {person.relatives.map((r) => (
                <li key={`${r.label}-${r.id}`} className="flex min-h-11 items-center gap-1 py-1">
                  <span className="text-ink-2">{r.label}</span>:{" "}
                  <a
                    href={`/people/${encodeURIComponent(r.id)}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenRelative(r.id);
                    }}
                    className="font-medium text-brand underline underline-offset-2"
                  >
                    {shown(r.fullName)}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        {language === "mr" && <NameSpelling name={person.fullName} />}
      </div>
      {adding && (
        <AddFamilyDialog
          person={person}
          onClose={() => setAdding(false)}
          onSaved={(message) => {
            setAdding(false);
            setAdded(message);
          }}
        />
      )}
      {confirming && (
        <ConfirmDialog
          // 5.2.1, exactly as written
          message={`Delete ${name}? This can't be undone. ${name} and all of their family links will be removed from the tree.`}
          confirmLabel="Delete"
          busy={busy}
          onCancel={() => setConfirming(false)}
          onConfirm={async () => {
            setBusy(true);
            const result = await deletePerson(id, answer);
            if (result.ok) return onDeleted();
            setWrong(result.message);
            setBusy(false);
          }}
        >
          <label className="mb-4 flex flex-col gap-1.5">
            <span className="label">Who is your favourite hero?</span>
            <input value={answer} onChange={(e) => setAnswer(e.target.value)} autoComplete="off" className="input" />
          </label>
          {wrong && (
            <p role="alert" className="error-text mb-4">
              {wrong}
            </p>
          )}
        </ConfirmDialog>
      )}
    </main>
  );
}
