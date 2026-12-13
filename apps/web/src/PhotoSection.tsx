import { useRef, useState } from "react";
import { PHOTO_MESSAGES } from "@family-tree/shared";
import { uploadPhoto, type Photo } from "./api.ts";
import { MAX_PHOTOS, compressForUpload, rejectionFor } from "./photoFiles.ts";

/**
 * Photos on the Edit form (1.7, 8.4). Each upload takes effect straight away, without
 * pressing Save, and Cancel doesn't undo it (1.11.3). A file over a limit or in the wrong
 * format is refused with its 1.7.4 message, and the rest of the record still saves (1.7.4).
 */
export function PhotoSection({ personId, photos, onChanged }: { personId: string; photos: Photo[]; onChanged: () => void }) {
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
      <PhotoGallery photos={photos} />
    </section>
  );
}

/** The thumbnails (8.4). "Make profile photo" and "Delete" arrive with UOW-18. */
export function PhotoGallery({ photos }: { photos: Photo[] }) {
  if (photos.length === 0) return <p className="text-ink-2">No photos yet.</p>;
  return (
    <ul aria-label="Photos" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {photos.map((photo, index) => (
        <li key={photo.id} className="overflow-hidden rounded-xl border border-line bg-surface-2">
          <img
            src={`/api/photos/${photo.id}`}
            alt={`Photo ${index + 1}`}
            data-testid="photo"
            data-photo-id={photo.id}
            width={photo.width}
            height={photo.height}
            className="aspect-square w-full object-cover"
          />
        </li>
      ))}
    </ul>
  );
}
