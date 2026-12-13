import { useCallback, useMemo, useState } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import { fetchAround, signOut, type Around } from "./api.ts";
import { SearchBox } from "./SearchBox.tsx";
import { TreeCanvas } from "./TreeCanvas.tsx";
import { visibleTree } from "./treeView.ts";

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
  onSelectPerson: (id: string) => void;
}) {
  const { notice, centerId, onAddPerson, onViewDetails, onSelectPerson } = props;
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  // 6.3.5: the center starts expanded. Expanding a node fetches one more generation (6.3.1);
  // a different center starts again from just the center. The center is always fetched, so it
  // is never hidden (6.3.4), even when collapsed.
  const [open, setOpen] = useState<{ centerId: string | null; ids: ReadonlySet<string> }>({ centerId: null, ids: new Set() });
  const expanded = useMemo<ReadonlySet<string>>(
    () => (centerId === null ? new Set() : open.centerId === centerId ? open.ids : new Set([centerId])),
    [centerId, open],
  );
  const toFetch = centerId === null ? [] : [centerId, ...[...expanded].filter((id) => id !== centerId)];
  const results = useQueries({ queries: toFetch.map((id) => ({ queryKey: ["around", id], queryFn: () => fetchAround(id) })) });
  const centerGone = centerId !== null && results[0]?.data === null;
  const updated = results.map((r) => r.dataUpdatedAt).join(",");
  const tree = useMemo(() => {
    if (centerId === null) return null;
    const arounds = new Map<string, Around>();
    toFetch.forEach((id, i) => {
      const data = results[i]?.data;
      if (data) arounds.set(id, data);
    });
    return arounds.has(centerId) ? visibleTree(centerId, expanded, arounds) : null;
    // results changes identity every render; dataUpdatedAt says when the data really changed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centerId, expanded, updated]);
  const toggle = useCallback(
    (id: string) => {
      const next = new Set(expanded);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      setOpen({ centerId, ids: next });
    },
    [centerId, expanded],
  );
  const viewDetails = useCallback((id: string) => onViewDetails(id), [onViewDetails]);

  async function onSignOut() {
    setBusy(true);
    await signOut();
    // Ask the server again who is signed in: now nobody, so the sign-in screen shows (9.2.5).
    await queryClient.invalidateQueries({ queryKey: ["me"] });
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center gap-2 border-b p-2">
        <SearchBox onSelect={onSelectPerson} />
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
        {centerGone && <p className="p-4">This person no longer exists.</p>}
        {tree && centerId && (
          <TreeCanvas key={centerId} around={tree} centerId={centerId} expanded={expanded} onToggle={toggle} onViewDetails={viewDetails} />
        )}
      </main>
    </div>
  );
}
