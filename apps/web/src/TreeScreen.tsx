import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { signOut } from "./api.ts";

/**
 * The tree screen (§8.1). §8 lists its top bar as: search box, "Add person", "Sign out".
 * "Add person" (UOW-04) and "Sign out" (UOW-03) exist so far; search arrives with UOW-13,
 * and the tree itself with UOW-10. The tree area stays empty until then (owner,
 * 2026-12-13).
 *
 * A notice from the last save (e.g. the story was shortened, 1.8.2) shows under the top
 * bar, and only right after that save.
 *
 * The top bar shows only while signed in: this screen is shown only then (App.tsx), and
 * the sign-in screen has no top bar (9.2.5, §8.1).
 */
export function TreeScreen({ notice, onAddPerson }: { notice: string | null; onAddPerson: () => void }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  async function onSignOut() {
    setBusy(true);
    await signOut();
    // Ask the server again who is signed in: now nobody, so the sign-in screen shows (9.2.5).
    await queryClient.invalidateQueries({ queryKey: ["me"] });
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-end gap-2 border-b p-2">
        <button type="button" onClick={onAddPerson} className="min-h-11 rounded border px-3">
          Add person
        </button>
        <button type="button" onClick={onSignOut} disabled={busy} className="min-h-11 rounded border px-3">
          Sign out
        </button>
      </header>
      {notice && (
        <p role="status" className="border-b bg-yellow-50 p-2">
          {notice}
        </p>
      )}
      <main data-testid="tree-screen" aria-label="Family tree" className="flex-1" />
    </div>
  );
}
