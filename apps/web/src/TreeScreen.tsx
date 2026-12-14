import { useCallback, useMemo, useState } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import { fetchAround, fetchFamily, signOut, type Around } from "./api.ts";
import { IconMinus, IconPlus, IconSignOut, IconUserPlus, Logo } from "./Icons.tsx";
import { LanguageSelect, useLanguage, useShownName } from "./language.tsx";
import { SearchBox } from "./SearchBox.tsx";
import { TreeCanvas } from "./TreeCanvas.tsx";
import { aroundEach, visibleTree } from "./treeView.ts";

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
  onCheckSpellings: () => void;
}) {
  const { notice, centerId, onAddPerson, onViewDetails, onSelectPerson, onCheckSpellings } = props;
  const queryClient = useQueryClient();
  const shown = useShownName();
  const { language } = useLanguage();
  const [busy, setBusy] = useState(false);
  // 6.3.5: the center starts expanded. Expanding a node fetches one more generation (6.3.1);
  // a different center starts again from just the center. The center is always fetched, so it
  // is never hidden (6.3.4), even when collapsed.
  // "family" is filled by "Expand all": what each person's node shows, so none of them is fetched again.
  const [open, setOpen] = useState<{ centerId: string | null; ids: ReadonlySet<string>; family?: ReadonlyMap<string, Around> }>({
    centerId: null,
    ids: new Set(),
  });
  const family = open.centerId === centerId ? open.family : undefined;
  const [loadingAll, setLoadingAll] = useState(false);
  const [allFailed, setAllFailed] = useState(false);
  // 6.3.8: says why a press brought nobody new. Gone at the next press.
  const [nothingMore, setNothingMore] = useState<string | null>(null);
  const expanded = useMemo<ReadonlySet<string>>(
    () => (centerId === null ? new Set() : open.centerId === centerId ? open.ids : new Set([centerId])),
    [centerId, open],
  );
  const toFetch = centerId === null ? [] : [centerId, ...[...expanded].filter((id) => id !== centerId && !family?.has(id))];
  // A dropped request on a phone or slow network is tried again before it counts as failed.
  const results = useQueries({
    queries: toFetch.map((id) => ({ queryKey: ["around", id], queryFn: () => fetchAround(id), retry: 2, retryDelay: 500 })),
  });
  const centerGone = centerId !== null && results[0]?.data === null;
  const updated = results.map((r) => r.dataUpdatedAt).join(",");
  const tree = useMemo(() => {
    if (centerId === null) return null;
    const arounds = new Map<string, Around>(family);
    toFetch.forEach((id, i) => {
      const data = results[i]?.data;
      if (data) arounds.set(id, data);
    });
    return arounds.has(centerId) ? visibleTree(centerId, expanded, arounds) : null;
    // results changes identity every render; dataUpdatedAt says when the data really changed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centerId, expanded, family, updated]);
  // A node whose relatives couldn't be fetched shows nobody, so its button goes back to "+"
  // and the next press asks again. Joined into text so the sets change only when they differ.
  const failedIds = toFetch.filter((_, i) => results[i]?.isError && results[i].data === undefined).join(",");
  const loadingIds = toFetch.filter((_, i) => results[i]?.isPending).join(",");
  const failed = useMemo<ReadonlySet<string>>(() => new Set(failedIds.split(",")), [failedIds]);
  const loading = useMemo<ReadonlySet<string>>(() => new Set(loadingIds.split(",")), [loadingIds]);
  const shownExpanded = useMemo<ReadonlySet<string>>(() => new Set([...expanded].filter((id) => !failed.has(id))), [expanded, failed]);
  const toggle = useCallback(
    (id: string) => {
      if (expanded.has(id) && failed.has(id)) {
        void queryClient.refetchQueries({ queryKey: ["around", id], exact: true });
        return;
      }
      const person = expanded.has(id) ? undefined : tree?.people.find((p) => p.id === id);
      const onScreen = new Set(tree?.people.map((p) => p.id));
      setNothingMore(person && person.relativeIds.every((r) => onScreen.has(r)) ? person.fullName : null);
      const next = new Set(expanded);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      setOpen({ centerId, ids: next, family });
    },
    [centerId, expanded, failed, family, tree, queryClient],
  );
  const allExpanded = family !== undefined && [...family.keys()].every((id) => expanded.has(id));

  /** Everyone connected to the center, or back to how the tree opens (6.3.5). */
  async function onExpandAll() {
    if (centerId === null) return;
    setAllFailed(false);
    setNothingMore(null);
    if (allExpanded) {
      setOpen({ centerId, ids: new Set([centerId]) });
      return;
    }
    setLoadingAll(true);
    try {
      const everyone = await queryClient.fetchQuery({ queryKey: ["family", centerId], queryFn: () => fetchFamily(centerId), retry: 2, retryDelay: 500 });
      const arounds = aroundEach(everyone);
      setOpen({ centerId, ids: new Set(arounds.keys()), family: arounds });
    } catch {
      setAllFailed(true);
    }
    setLoadingAll(false);
  }
  const viewDetails = useCallback((id: string) => onViewDetails(id), [onViewDetails]);

  async function onSignOut() {
    setBusy(true);
    await signOut();
    // Ask the server again who is signed in: now nobody, so the sign-in screen shows (9.2.5).
    await queryClient.invalidateQueries({ queryKey: ["me"] });
  }

  return (
    <div className="flex h-dvh flex-col">
      {/* On a phone the search box drops to its own full-width row under the logo and buttons. */}
      <header className="z-30 flex flex-wrap items-center gap-x-2 gap-y-2 border-b border-line bg-surface px-3 py-2 sm:flex-nowrap sm:gap-x-3">
        <Logo />
        <div className="order-last flex w-full gap-2 sm:order-none sm:w-auto sm:flex-1">
          <div className="min-w-0 flex-1">
            <SearchBox onSelect={onSelectPerson} />
          </div>
          <LanguageSelect />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={onAddPerson} className="btn btn-primary">
            <IconUserPlus />
            <span>Add person</span>
          </button>
          <button type="button" onClick={onSignOut} disabled={busy} className="btn btn-quiet">
            <IconSignOut />
            <span className="sr-only sm:not-sr-only">Sign out</span>
          </button>
        </div>
      </header>
      {notice && (
        <p role="status" className="border-b border-line bg-notice-soft px-4 py-2 text-sm font-medium text-notice-ink">
          {notice}
        </p>
      )}
      {allFailed && (
        <p role="alert" className="border-b border-line bg-notice-soft px-4 py-2 text-sm font-medium text-notice-ink">
          Couldn't load the whole family. Press "Expand all" to try again.
        </p>
      )}
      <main data-testid="tree-screen" className="relative flex-1 bg-bg">
        {centerGone && <p className="p-6 text-center text-ink-2">This person no longer exists.</p>}
        {centerId === null && <EmptyTree />}
        {language === "mr" && (
          <button type="button" onClick={onCheckSpellings} className="btn absolute top-3 left-3 z-10 bg-surface shadow-card">
            Check spellings
          </button>
        )}
        {tree && !centerGone && (
          <button
            type="button"
            onClick={onExpandAll}
            disabled={loadingAll}
            aria-busy={loadingAll}
            className="btn absolute top-3 right-3 z-10 bg-surface shadow-card"
          >
            {allExpanded ? <IconMinus /> : <IconPlus />}
            <span>{allExpanded ? "Collapse all" : "Expand all"}</span>
          </button>
        )}
        {nothingMore && (
          <p role="status" className="absolute bottom-3 left-3 z-10 max-w-[75%] rounded-lg border border-line bg-surface px-3 py-2 text-sm shadow-card">
            Everyone directly related to {shown(nothingMore)} is already on the tree.
          </p>
        )}
        {tree && centerId && (
          <TreeCanvas
            key={`${centerId}:${family ? "all" : "one"}`}
            fitAll={family !== undefined}
            around={tree}
            centerId={centerId}
            expanded={shownExpanded}
            loading={loading}
            onToggle={toggle}
            onViewDetails={viewDetails}
          />
        )}
      </main>
    </div>
  );
}

/** Shown at "/" until the own record (UOW-16) decides where the tree opens. */
function EmptyTree() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
      <Logo size={64} />
      <p className="max-w-xs text-ink-2">Search for someone above to see their family, or add a new person.</p>
    </div>
  );
}
