import { useRef, useState } from "react";
import { PHOTO_MESSAGES } from "@family-tree/shared";
import { deletePhoto, setProfilePhoto, uploadPhoto, type Photo } from "./api.ts";
import { ConfirmDialog } from "./ConfirmDialog.tsx";
import { MAX_PHOTOS, compressForUpload, rejectionFor } from "./photoFiles.ts";

/**
 * Photos on the Edit form (1.7, 8.4). Each upload takes effect straight away, without
 * pressing Save, and Cancel doesn't undo it (1.11.3). A file over a limit or in the wrong
 * format is refused with its 1.7.4 message, and the rest of the record still saves (1.7.4).
 */
export function PhotoSection(props: { personId: string; photos: Photo[]; profilePhotoId: string | null; onChanged: () => void }) {
  const { personId, photos, profilePhotoId, onChanged } = props;
  const [messages, setMessages] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  async function add(files: FileList) {
    setMessages([]);
    setBusy(true);
    const refused: string[] = [];
    let room = MAX_PHOTOS - photos.length;
    try {
      for (const file of Array.from(files)) {
        const rejection = rejectionFor(file);
        if (rejection) {
          refused.push(rejection);
          continue;
        }
        if (room <= 0) {
          if (!refused.includes(PHOTO_MESSAGES.tooManyPhotos)) refused.push(PHOTO_MESSAGES.tooManyPhotos);
          continue;
        }
        try {
          const result = await uploadPhoto(personId, await compressForUpload(file));
          if (result.ok) room -= 1;
          else if (!refused.includes(result.message)) refused.push(result.message);
        } catch {
          // A photo the browser can't read or compress (1.7.4): refused, nothing else changes.
          if (!refused.includes(PHOTO_MESSAGES.wrongFormat(file.name))) refused.push(PHOTO_MESSAGES.wrongFormat(file.name));
        }
      }
    } finally {
      setBusy(false);
      if (picker.current) picker.current.value = "";
      setMessages(refused);
      onChanged();
    }
  }

  return (
    <section className="card flex flex-col gap-4">
      <h2 className="card-title mb-0">Photos</h2>
      <div>
        <label className="label" htmlFor="photo-picker">
          Add photos
        </label>
        <input
          id="photo-picker"
          ref={picker}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/heic,image/heif,.jpg,.jpeg,.png,.heic,.heif"
          disabled={busy}
          onChange={(e) => e.target.files && e.target.files.length > 0 && void add(e.target.files)}
          className="input"
        />
        <p className="hint">JPG, PNG or HEIC, up to 10 MB each, {MAX_PHOTOS} photos per person. Photos save at once, without pressing Save.</p>
        {messages.length > 0 && (
          <div role="alert" className="mt-2 flex flex-col gap-1">
            {messages.map((message) => (
              <p key={message} className="error-text">
                {message}
              </p>
            ))}
          </div>
        )}
      </div>
      <PhotoGallery personId={personId} photos={photos} profilePhotoId={profilePhotoId} onChanged={onChanged} />
    </section>
  );
}

/**
 * The photo gallery (8.4): thumbnails, each with "Make profile photo" and "Delete". Delete
 * asks first with the 1.7.7 message, and Cancel deletes nothing. The photo marked as the
 * profile photo is labeled "Profile" and shows on the person's node (1.7.2).
 */
export function PhotoGallery({
  personId,
  photos,
  profilePhotoId,
  onChanged,
  onOpen,
}: {
  personId: string;
  photos: Photo[];
  profilePhotoId: string | null;
  onChanged: () => void;
  /** 8.5: on a phone, a tap on a photo opens it full screen. */
  onOpen?: (index: number) => void;
}) {
  const [deleting, setDeleting] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (photos.length === 0) return <p className="text-ink-2">No photos yet.</p>;

  async function act(work: () => Promise<void>) {
    setBusy(true);
    try {
      await work();
    } finally {
      setBusy(false);
      setDeleting(null);
      onChanged();
    }
  }

  return (
    <>
      <ul aria-label="Photos" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((photo, index) => {
          const isProfile = photo.id === profilePhotoId;
          return (
            <li key={photo.id} className="overflow-hidden rounded-xl border border-line bg-surface-2">
              <img
                src={`/api/photos/${photo.id}`}
                alt={`Photo ${index + 1}`}
                data-testid="photo"
                data-photo-id={photo.id}
                width={photo.width}
                height={photo.height}
                className="aspect-square w-full object-cover"
                {...(onOpen && { role: "button", tabIndex: 0, onClick: () => onOpen(index), onKeyDown: (e: { key: string }) => e.key === "Enter" && onOpen(index) })}
              />
              <div className="flex flex-col gap-1 p-2">
                {isProfile ? (
                  <span data-testid="profile-mark" className="chip justify-center">
                    Profile
                  </span>
                ) : (
                  <button
                    type="button"
                    aria-label={`Make photo ${index + 1} the profile photo`}
                    disabled={busy}
                    onClick={() => void act(() => setProfilePhoto(personId, photo.id))}
                    className="btn btn-small justify-center"
                  >
                    Make profile photo
                  </button>
                )}
                <button
                  type="button"
                  aria-label={`Delete photo ${index + 1}`}
                  disabled={busy}
                  onClick={() => setDeleting(photo.id)}
                  className="btn btn-small btn-danger justify-center"
                >
                  Delete
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {deleting !== null && (
        <ConfirmDialog
          // 1.7.7, exactly as written
          message={PHOTO_MESSAGES.confirmDelete}
          confirmLabel="Delete"
          busy={busy}
          onConfirm={() => void act(() => deletePhoto(deleting))}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
}
