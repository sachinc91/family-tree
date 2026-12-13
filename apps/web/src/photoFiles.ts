// Preparing a picked photo for upload (Vision Doc 1.7.1, 1.7.4, 1.7.5). Everything here runs
// in the browser: the limits are checked on the file the admin picked, then the photo is
// shrunk to at most 2,048 px on its longest side and turned into a JPG of at most 500 KB.
import { PHOTO_MESSAGES } from "@family-tree/shared";

/** 1.7.1: the limit on the picked file, before compression. */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
/** 1.7.1: up to 20 photos per person. */
export const MAX_PHOTOS = 20;
/** 1.7.5: what the server is sent. */
const MAX_UPLOAD_MB = 0.5;
const MAX_PIXELS = 2048;

const HEIC_TYPES = ["image/heic", "image/heif"];
const SUPPORTED = ["image/jpeg", "image/png", ...HEIC_TYPES];

/** iPhone photos often arrive with an empty type, so the name settles it (1.7.1). */
function typeOf(file: File): string {
  if (file.type !== "") return file.type.toLowerCase();
  if (/\.hei[cf]$/i.test(file.name)) return "image/heic";
  if (/\.jpe?g$/i.test(file.name)) return "image/jpeg";
  if (/\.png$/i.test(file.name)) return "image/png";
  return "";
}

/** The 1.7.4 message for a file that can't be used, or null when it can. */
export function rejectionFor(file: File): string | null {
  if (!SUPPORTED.includes(typeOf(file))) return PHOTO_MESSAGES.wrongFormat(file.name);
  if (file.size > MAX_FILE_BYTES) return PHOTO_MESSAGES.tooLarge(file.name);
  return null;
}

/**
 * The JPG to upload (1.7.5). HEIC is decoded first, so the stored photo shows in every
 * supported browser (1.7.1); both libraries load only when a photo is actually picked.
 */
export async function compressForUpload(file: File): Promise<Blob> {
  let image: Blob = file;
  if (HEIC_TYPES.includes(typeOf(file))) {
    const { default: heic2any } = await import("heic2any");
    const converted = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.9 });
    image = Array.isArray(converted) ? converted[0]! : converted;
  }
  const { default: compress } = await import("browser-image-compression");
  const asFile = image instanceof File ? image : new File([image], "photo.jpg", { type: "image/jpeg" });
  return compress(asFile, {
    maxSizeMB: MAX_UPLOAD_MB,
    maxWidthOrHeight: MAX_PIXELS, // only shrinks; a smaller photo is never enlarged (1.7.5)
    fileType: "image/jpeg",
    useWebWorker: false,
    initialQuality: 0.85,
  });
}
