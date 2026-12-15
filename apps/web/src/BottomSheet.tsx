import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { IconX } from "./Icons.tsx";

/**
 * A panel that slides up from the bottom of a phone screen (8.5). It closes on the × button,
 * a tap on the dimmed page behind it, the Escape key, or a downward swipe on its top bar.
 * Focus moves into it when it opens and goes back where it was when it closes.
 */
export function BottomSheet(props: { label: string; onClose: () => void; children: ReactNode; testId?: string }) {
  const { label, onClose, children, testId } = props;
  const panel = useRef<HTMLDivElement>(null);
  const start = useRef<number | null>(null);
  const [drag, setDrag] = useState(0);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    // A photo opened from the sheet closes first; the sheet stays.
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("[data-testid=photo-viewer]") && onClose();
    document.addEventListener("keydown", onKey);
    // The page behind must not scroll while the sheet is open.
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div aria-hidden="true" onClick={onClose} className="sheet-backdrop absolute inset-0 bg-black/40" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        data-testid={testId}
        style={{ transform: drag > 0 ? `translateY(${drag}px)` : undefined }}
        className="sheet-panel relative flex max-h-[88dvh] flex-col rounded-t-2xl border-t border-line bg-surface shadow-card outline-none"
      >
        {/* The top bar: drag it down to close. */}
        <div
          className="flex shrink-0 touch-none items-center gap-2 px-4 pt-2 pb-1"
          onTouchStart={(e) => (start.current = e.touches[0]!.clientY)}
          onTouchMove={(e) => start.current !== null && setDrag(Math.max(0, e.touches[0]!.clientY - start.current))}
          onTouchEnd={() => {
            if (drag > 80) onClose();
            start.current = null;
            setDrag(0);
          }}
        >
          <span aria-hidden="true" className="absolute top-2 left-1/2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-line-strong" />
          <span className="flex-1" />
          <button type="button" onClick={onClose} aria-label="Close" className="btn btn-quiet mt-2 h-11 w-11 px-0">
            <IconX />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
