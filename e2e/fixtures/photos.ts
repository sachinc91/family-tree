// Picking photos in a test (Vision Doc 1.7). The files are made inside the page, so they are
// real images the browser can decode, and handed to the file input the way a picker would.
import { expect, type Page } from "@playwright/test";

export type MadeFile = {
  name: string;
  /** "image/jpeg", "image/png", or "text/plain" for a file that isn't an image at all. */
  type: string;
  width?: number;
  height?: number;
  /** Pad the file out to exactly this many bytes, for the 10 MB limit (1.7.1). */
  padToBytes?: number;
};

/**
 * Put files on the "Add photos" input, as the device's picker would, and wait for every
 * upload the page starts. Each photo is drawn in a canvas at the asked-for size, so the
 * stored file really has those pixels (1.7.5).
 */
export async function pickPhotos(page: Page, files: MadeFile[], expectUploads?: number): Promise<number[]> {
  const uploads: Promise<number>[] = [];
  const sent = (f: MadeFile) => f.type.startsWith("image/") && (f.padToBytes ?? 0) <= 10 * 1024 * 1024;
  const expected = expectUploads ?? files.filter(sent).length;
  for (let i = 0; i < expected; i++) {
    uploads.push(
      page
        .waitForResponse((r) => r.request().method() === "POST" && /\/api\/people\/[^/]+\/photos$/.test(new URL(r.url()).pathname), {
          timeout: 60_000,
        })
        .then((r) => r.status()),
    );
  }
  await page.evaluate(async (wanted) => {
    const transfer = new DataTransfer();
    for (const file of wanted) {
      let bytes: Uint8Array<ArrayBuffer>;
      if (!file.type.startsWith("image/")) {
        bytes = new TextEncoder().encode("not an image");
      } else {
        const canvas = document.createElement("canvas");
        canvas.width = file.width ?? 1200;
        canvas.height = file.height ?? 800;
        const paint = canvas.getContext("2d")!;
        // Something a camera might produce: smooth shading with a few shapes. Random noise
        // would make a file that can't be compressed, which no real photo is.
        const sky = paint.createLinearGradient(0, 0, canvas.width, canvas.height);
        sky.addColorStop(0, "#1f4f82");
        sky.addColorStop(0.5, "#d9a441");
        sky.addColorStop(1, "#2e6b4f");
        paint.fillStyle = sky;
        paint.fillRect(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < 12; i++) {
          paint.fillStyle = `rgba(${(i * 37) % 255}, ${(i * 71) % 255}, ${(i * 113) % 255}, 0.6)`;
          paint.beginPath();
          paint.arc((canvas.width / 13) * (i + 1), (canvas.height / 3) * (1 + (i % 2)), canvas.width / 14, 0, Math.PI * 2);
          paint.fill();
        }
        const blob = await new Promise<Blob>((done) => canvas.toBlob((b) => done(b!), file.type, 0.95));
        bytes = new Uint8Array(await blob.arrayBuffer());
      }
      if (file.padToBytes && file.padToBytes > bytes.byteLength) {
        const padded = new Uint8Array(file.padToBytes);
        padded.set(bytes);
        bytes = padded;
      }
      transfer.items.add(new File([bytes], file.name, { type: file.type }));
    }
    const input = document.querySelector<HTMLInputElement>("#photo-picker")!;
    input.files = transfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, files);
  return Promise.all(uploads);
}

/** The photos shown on the open record (8.4), in order. */
export function shownPhotos(page: Page) {
  return page.getByTestId("photo");
}

/** The pixel size the browser really loaded for a shown photo (1.7.5). */
export async function shownSize(page: Page, index: number): Promise<{ width: number; height: number }> {
  const photo = shownPhotos(page).nth(index);
  await expect(photo).toBeVisible();
  return photo.evaluate(async (img: HTMLImageElement) => {
    if (!img.complete) await new Promise((done) => img.addEventListener("load", done, { once: true }));
    return { width: img.naturalWidth, height: img.naturalHeight };
  });
}
