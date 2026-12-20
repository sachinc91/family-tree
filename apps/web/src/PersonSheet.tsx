import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AddFamilyDialog } from "./AddFamilyDialog.tsx";
import { fetchDetails } from "./api.ts";
import { Avatar } from "./Avatar.tsx";
import { BottomSheet } from "./BottomSheet.tsx";
import { fieldsOf, isWebLink } from "./DetailsScreen.tsx";
import { IconEye, IconTarget, IconUserPlus } from "./Icons.tsx";
import { PhotoViewer } from "./PhotoViewer.tsx";
import { useShownName } from "./language.tsx";

/**
 * "View details" on a phone (6.4, 8.5): the person's record in a bottom sheet over the tree, so
 * the tree is still there behind it. The full record screen, with relatives, photo actions and
 * Delete, is one tap away. The same request as the full record, so opening that is instant.
 * Every value is plain text (1.9).
 */
export function PersonSheet(props: {
  id: string;
  /** "Show their family": absent for the person the tree is already centred on. */
  onCenter?: () => void;
  onFullDetails: () => void;
  onEdit: () => void;
  onClose: () => void;
}) {
  const { id, onCenter, onFullDetails, onEdit, onClose } = props;
  const found = useQuery({ queryKey: ["details", id], queryFn: () => fetchDetails(id) });
  const shown = useShownName();
  const [photoAt, setPhotoAt] = useState<number | null>(null);
  /** "Add family": the dialog, and what the last save added. */
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  const person = found.data;

  return (
    <BottomSheet label={person ? shown(person.fullName) : "Person details"} onClose={onClose} testId="person-sheet">
      {found.isPending && <p className="py-8 text-center text-ink-2">Loading…</p>}
      {found.isError && <p className="py-8 text-center text-ink-2">Couldn't load this person. Close and try again.</p>}
      {person === null && <p className="py-8 text-center text-ink-2">This person no longer exists.</p>}
      {person && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <Avatar gender={person.gender} size="h-16 w-16" profilePhotoId={person.profilePhotoId} />
            <h2 className="min-w-0 flex-1 text-xl font-semibold break-words">{shown(person.fullName)}</h2>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {onCenter && (
              <button type="button" onClick={onCenter} className="btn col-span-2">
                <IconTarget size={18} />
                Show their family
              </button>
            )}
            <button type="button" onClick={onFullDetails} className="btn">
              <IconEye size={18} />
              Full details
            </button>
            <button type="button" onClick={onEdit} className="btn btn-primary">
              Edit
            </button>
            <button type="button" onClick={() => {
                setAdded(null);
                setAdding(true);
              }} className="btn col-span-2">
              <IconUserPlus />
              Add family
            </button>
          </div>
          {added && (
            <p role="status" className="rounded-lg bg-brand-soft px-3 py-2">
              {added}
            </p>
          )}
          <dl className="flex flex-col gap-2">
            {fieldsOf(person).map((f) => (
              <div key={f.label} className="flex flex-col">
                <dt className="text-sm text-ink-2">{f.label}</dt>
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
          {person.photos.length > 0 && (
            <section aria-label="Photos">
              <h3 className="card-title">Photos ({person.photos.length})</h3>
              <ul className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1">
                {person.photos.map((photo, index) => (
                  <li key={photo.id} className="shrink-0 snap-start">
                    <button type="button" onClick={() => setPhotoAt(index)} aria-label={`Open photo ${index + 1}`} className="block overflow-hidden rounded-xl border border-line">
                      <img src={`/api/photos/${photo.id}`} alt="" loading="lazy" className="h-24 w-24 object-cover" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
      {person && adding && (
        <AddFamilyDialog
          person={person}
          onClose={() => setAdding(false)}
          onSaved={(message) => {
            setAdding(false);
            setAdded(message);
          }}
        />
      )}
      {person && photoAt !== null && <PhotoViewer photos={person.photos} start={photoAt} onClose={() => setPhotoAt(null)} />}
    </BottomSheet>
  );
}
