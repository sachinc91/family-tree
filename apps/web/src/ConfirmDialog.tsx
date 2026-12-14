import { useEffect, useRef, type ReactNode } from "react";

/**
 * A question with two buttons, such as the delete confirmation (5.2.1, §8.1): the message,
 * a confirm button and "Cancel". Cancel, Escape, or a click outside the box all close it
 * and change nothing (5.2.1: "choosing Cancel, or closing the message, deletes nothing").
 * The message is plain text (1.9).
 */
export function ConfirmDialog(props: {
  message: string;
  confirmLabel: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  /** Anything to fill in before confirming, shown under the message. */
  children?: ReactNode;
}) {
  const { message, confirmLabel, busy, onConfirm, onCancel, children } = props;
  const panel = useRef<HTMLDivElement>(null);
  // Keyboard focus goes into the box when it opens, and Escape closes it.
  useEffect(() => panel.current?.focus(), []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onCancel()}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-message"
        tabIndex={-1}
        ref={panel}
        className="w-full max-w-md rounded-t-2xl bg-surface p-5 shadow-card sm:rounded-2xl"
      >
        <p id="confirm-message" className="mb-5 break-words">
          {message}
        </p>
        {children}
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <button type="button" disabled={busy} onClick={onConfirm} className="btn btn-primary border-danger bg-danger text-on-brand hover:bg-danger/90">
            {confirmLabel}
          </button>
          <button type="button" disabled={busy} onClick={onCancel} className="btn">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
