import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchAround, signOut } from "./api.ts";
import { TreeCanvas } from "./TreeCanvas.tsx";

/**
 * The tree screen (§8.1). §8 lists its top bar as: search box, "Add person", "Sign out".
 * "Add person" (UOW-04) and "Sign out" (UOW-03) exist so far; search arrives with UOW-13.
 *
 * Below the bar, the tree centered on one person with one generation around them (6.1).
 * Until the own record exists (UOW-16) the tree is centered only when the address names
 * a person (/tree/<id>); at "/" the tree area stays empty.
 *
 * A notice from the last save (e.g. the story was shortened, 1.8.2) shows under the top
 * bar, and only right after that save.
 *
 * The top bar shows only while signed in: this screen is shown only then (App.tsx), and
 * the sign-in screen has no top bar (9.2.5, §8.1).
 */
export function TreeScreen(props: {
  notice: string | null;
  centerId: string | null;
  onAddPerson: () => void;
  onViewDetails: (id: string) => void;
}) {
  const { notice, centerId, onAddPerson, onViewDetails } = props;
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const around = useQuery({
    queryKey: ["around", centerId],
    queryFn: () => fetchAround(centerId!),
    enabled: centerId !== null,
  });
  const viewDetails = useCallback((id: string) => onViewDetails(id), [onViewDetails]);

  async function onSignOut() {
    setBusy(true);
    await signOut();
    // Ask the server again who is signed in: now nobody, so the sign-in screen shows (9.2.5).
    await queryClient.invalidateQueries({ queryKey: ["me"] });
  }

  return (
    <div className="flex h-dvh flex-col">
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
      <main data-testid="tree-screen" className="relative flex-1">
        {around.data === null && <p className="p-4">This person no longer exists.</p>}
        {around.data && centerId && <TreeCanvas around={around.data} centerId={centerId} onViewDetails={viewDetails} />}
      </main>
    </div>
  );
}
