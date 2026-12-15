import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Photo } from "./api.ts";
import { IconArrowLeft, IconX } from "./Icons.tsx";

/**
 * One photo at a time, filling a phone screen (8.4, 8.5). Swipe or use the arrows to move
 * between photos; × or Escape closes it. Pinch-zoom is the browser's own.
 */
export function PhotoViewer(props: { photos: Photo[]; start: number; onClose: () => void }) {
  const { photos, onClose } = props;
  const [index, setIndex] = useState(props.start);
  const touchX = useRef<number | null>(null);
  const count = photos.length;
  const go = (step: number) => setIndex((i) => (i + step + count) % count);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setIndex((i) => (i + 1) % count);
      if (e.key === "ArrowLeft") setIndex((i) => (i - 1 + count) % count);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [count, onClose]);

  const photo = photos[index];
  if (!photo) return null;
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      data-testid="photo-viewer"
      className="fixed inset-0 z-[60] flex flex-col bg-black text-white"
      onTouchStart={(e) => (touchX.current = e.touches.length === 1 ? e.touches[0]!.clientX : null)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const moved = e.changedTouches[0]!.clientX - touchX.current;
        if (Math.abs(moved) > 50 && count > 1) go(moved < 0 ? 1 : -1);
        touchX.current = null;
      }}
    >
      <div className="flex items-center justify-between px-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <span className="px-3 text-sm" aria-live="polite">
          {index + 1} / {count}
        </span>
        <button type="button" onClick={onClose} aria-label="Close photo" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10">
          <IconX />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center">
        <img src={`/api/photos/${photo.id}`} alt={`Photo ${index + 1}`} className="max-h-full max-w-full object-contain" />
      </div>
      {count > 1 && (
        <div className="flex justify-between px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10">
            <IconArrowLeft />
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Next photo" className="flex h-11 w-11 rotate-180 items-center justify-center rounded-full hover:bg-white/10">
            <IconArrowLeft />
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
}
