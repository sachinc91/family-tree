// Phone layout (§7.3, 8.5): below Tailwind's "sm" breakpoint (640 px) the screens switch to their
// phone layout. From 640 px up nothing changes, so the desktop screens stay exactly as they are.
import { useSyncExternalStore } from "react";

const QUERY = "(max-width: 639.98px)";

function subscribe(onChange: () => void) {
  const list = window.matchMedia(QUERY);
  list.addEventListener("change", onChange);
  return () => list.removeEventListener("change", onChange);
}

/** True on a phone-sized screen. Read at once, so the first paint is already the right layout. */
export function useIsPhone(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
