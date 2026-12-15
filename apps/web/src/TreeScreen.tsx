import { useCallback, useMemo, useState } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchAround, fetchFamily, signOut, type Around } from "./api.ts";
import { IconMinus, IconPlus, IconRelation, IconSignOut, IconUserPlus, Logo } from "./Icons.tsx";
import { LanguageSelect, useLanguage, useShownName } from "./language.tsx";
import { SearchBox } from "./SearchBox.tsx";
import { TreeCanvas } from "./TreeCanvas.tsx";
import { aroundEach, Kin, relationLabels, subFamily, TREE_VIEWS, viewSet, visibleTree, type TreeView } from "./treeView.ts";
import { titleCase } from "@family-tree/shared";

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
  /** 6.3.9: which people "Expand all" brings in, and what the cards say. */
  view: TreeView;
  onChangeView: (view: TreeView) => void;
  /** Centers the tree on someone, keeping the view. */
  onCenter: (id: string) => void;
  onAddPerson: () => void;
  onViewDetails: (id: string) => void;
  onSelectPerson: (id: string) => void;
  onCheckSpellings: () => void;
  /** 6.8: the relation finder. */
  onFindRelation: () => void;
}) {
  const { notice, centerId, view, onChangeView, onCenter, onAddPerson, onViewDetails, onSelectPerson, onCheckSpellings, onFindRelation } = props;
  const queryClient = useQueryClient();
  const shown = useShownName();
  const { language } = useLanguage();
  const [busy, setBusy] = useState(false);
  // 6.3.5: the center starts expanded. Expanding a node fetches one more generation (6.3.1);
  // a different center starts again from just the center. The center is always fetched, so it
  // is never hidden (6.3.4), even when collapsed.
  // "family" is filled by "Expand all": what each person's node shows, so none of them is fetched again.
  // A different center or view starts again from how the tree opens.
  const [open, setOpen] = useState<{
    centerId: string | null;
    view: TreeView;
    ids: ReadonlySet<string>;
    family?: ReadonlyMap<string, Around>;
  }>({ centerId: null, view: "surname", ids: new Set() });
  const current = open.centerId === centerId && open.view === view;
  const family = current ? open.family : undefined;
  const [loadingAll, setLoadingAll] = useState(false);
  const [allFailed, setAllFailed] = useState(false);
  // 6.3.8: says why a press brought nobody new. Gone at the next press.
  const [nothingMore, setNothingMore] = useState<string | null>(null);
  const expanded = useMemo<ReadonlySet<string>>(
    () => (centerId === null ? new Set() : current ? open.ids : new Set([centerId])),
    [centerId, current, open],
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
      setOpen({ centerId, view, ids: next, family });
    },
    [centerId, view, expanded, failed, family, tree, queryClient],
  );
  const allExpanded = family !== undefined && [...family.keys()].every((id) => expanded.has(id));
  const allCollapsed = family === undefined && expanded.size === 1;

  // The whole connected family, read once per center and kept: every view is worked out from it
  // (6.3.9). The Surname view loads it only for "Expand all", as before (6.3.7, 9.5).
  const familyQuery = useQuery({
    queryKey: ["family", centerId],
    queryFn: () => fetchFamily(centerId!),
    enabled: centerId !== null && (view !== "surname" || family !== undefined),
    retry: 2,
    retryDelay: 500,
  });
  const kin = useMemo(() => (familyQuery.data ? new Kin(familyQuery.data) : undefined), [familyQuery.data]);
  const line = useMemo(() => (kin && centerId && kin.byId.has(centerId) ? kin.lineOf(centerId) : undefined), [kin, centerId]);
  const familyName = line && centerId && kin ? kin.byId.get(kin.rootOf(centerId))?.lastName : undefined;
  /** The short line on each card (6.3.9): a relation, "Married in", or a married daughter's birth name. */
  const tags = useMemo(() => {
    const tags = new Map<string, string>();
    if (!centerId) return tags;
    if (view === "relationship") {
      if (kin && kin.byId.has(centerId)) for (const [id, label] of relationLabels(kin, centerId)) tags.set(id, label);
      tags.set(centerId, "Selected");
      return tags;
    }
    const people = new Map((tree?.people ?? []).map((p) => [p.id, p]));
    // Someone outside the family's own line either married into it, or (in the Extended view)
    // belongs to the family of someone who did.
    for (const p of tree?.people ?? []) {
      if (!kin || !line || line.has(p.id) || !kin.byId.has(p.id)) continue;
      const marriedIn = [...kin.spousesOf(p.id), ...kin.childrenOf(p.id)].some((s) => line.has(s));
      tags.set(p.id, marriedIn ? "Married in" : `${titleCase(kin.byId.get(kin.rootOf(p.id))!.lastName)} family`);
    }
    // A married daughter whose last name is now her husband's keeps her birth name in view.
    for (const l of tree?.links ?? []) {
      if (l.kind !== "parent" || l.role !== "father") continue;
      const child = people.get(l.childId);
      const father = people.get(l.parentId) ?? kin?.byId.get(l.parentId);
      if (child?.gender === "FEMALE" && !tags.has(child.id) && father && father.lastName.trim().toLowerCase() !== child.lastName.trim().toLowerCase()) {
        tags.set(child.id, `née ${titleCase(father.lastName)}`);
      }
    }
    return tags;
  }, [centerId, view, kin, line, tree]);

  /** Everyone in this view (6.3.9), each node expanded. */
  async function onExpandAll() {
    if (centerId === null) return;
    setAllFailed(false);
    setNothingMore(null);
    setLoadingAll(true);
    try {
      const everyone = await queryClient.fetchQuery({ queryKey: ["family", centerId], queryFn: () => fetchFamily(centerId), retry: 2, retryDelay: 500 });
      const arounds = aroundEach(subFamily(everyone, viewSet(view, new Kin(everyone), centerId)));
      setOpen({ centerId, view, ids: new Set(arounds.keys()), family: arounds });
    } catch {
      setAllFailed(true);
    }
    setLoadingAll(false);
  }

  /** Back to how the tree opens (6.3.5). Only what is on screen changes; nothing is saved. */
  function onCollapseAll() {
    if (centerId === null) return;
    setAllFailed(false);
    setNothingMore(null);
    setOpen({ centerId, view, ids: new Set([centerId]) });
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
          <button type="button" onClick={onFindRelation} className="btn btn-quiet" title="How are they related?">
            <IconRelation />
            <span className="sr-only lg:not-sr-only">Find relation</span>
          </button>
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
        {centerId !== null && !centerGone && (
          // Laid over the canvas, as the one Expand all button was, so the tree keeps its full height.
          <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-start gap-2 *:pointer-events-auto">
            {/* 6.3.9: the three views. The chosen one is filled in. */}
            <div role="radiogroup" aria-label="Tree view" className="flex w-full rounded-xl border border-line bg-surface p-1 shadow-card sm:w-auto">
              {TREE_VIEWS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={v.id === view}
                  onClick={() => v.id !== view && onChangeView(v.id)}
                  className={`min-h-10 flex-1 rounded-lg px-3 text-sm font-semibold whitespace-nowrap transition-colors sm:flex-none ${
                    v.id === view ? "bg-brand text-on-brand shadow-card" : "text-ink-2 hover:bg-surface hover:text-ink"
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
            {familyName && view !== "relationship" && (
              <h2 data-testid="family-name" className="self-center truncate rounded-lg bg-surface/90 px-2 py-1 text-sm font-semibold text-ink-2">
                {shown(titleCase(familyName))} family
              </h2>
            )}
            <div className="ml-auto flex items-center gap-2">
              {language === "mr" && (
                <button type="button" onClick={onCheckSpellings} className="btn bg-surface shadow-card">
                  Check spellings
                </button>
              )}
              <button type="button" onClick={onExpandAll} disabled={!tree || loadingAll || allExpanded} aria-busy={loadingAll} className="btn bg-surface shadow-card">
                <IconPlus />
                <span>Expand all</span>
              </button>
              <button type="button" onClick={onCollapseAll} disabled={!tree || allCollapsed} className="btn bg-surface shadow-card">
                <IconMinus />
                <span>Collapse all</span>
              </button>
            </div>
          </div>
        )}
        {nothingMore && (
          <p role="status" className="absolute bottom-3 left-3 z-10 max-w-[75%] rounded-lg border border-line bg-surface px-3 py-2 text-sm shadow-card">
            Everyone directly related to {shown(nothingMore)} is already on the tree.
          </p>
        )}
        {tree && centerId && (
          <TreeCanvas
            key={`${centerId}:${view}:${family ? "all" : "one"}`}
            fitAll={family !== undefined}
            around={tree}
            centerId={centerId}
            expanded={shownExpanded}
            loading={loading}
            onToggle={toggle}
            onViewDetails={viewDetails}
            onCenter={onCenter}
            tags={tags}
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
