import type { Around, SpouseStatus, TreePerson } from "./api.ts";
import { Avatar } from "./Avatar.tsx";
import { IconEye } from "./Icons.tsx";
import { useShownName } from "./language.tsx";
import { byAge, Kin } from "./treeView.ts";

/**
 * The phone tree (8.5): one person at a time, read top to bottom, instead of the whole canvas.
 *
 *   Parents
 *     │
 *   The person            ← "Details" opens the bottom sheet
 *   Brothers and sisters  (side by side, scrolls sideways)
 *     │
 *   ♥ Each marriage, with the children of that marriage under it
 *   Children whose other parent isn't recorded
 *
 * Tapping anyone centres the tree on them, so the family is walked one step at a time and the
 * browser's Back button retraces the steps. Only "/around" is needed (6.1), never the whole family.
 *
 * Marriages and children follow the canvas (6.3.6, Option B in 6.3.9): every husband or wife is
 * shown, and each child sits under the marriage they were born to. `viewIds`, when given, is who the
 * chosen view shows (treeView.viewSet); anyone else is left out, as on the canvas.
 */
export function FocusTree(props: {
  around: Around;
  centerId: string;
  tags: ReadonlyMap<string, string>;
  viewIds?: ReadonlySet<string>;
  onCenter: (id: string) => void;
  onDetails: (id: string) => void;
  onEdit: (id: string) => void;
}) {
  const { around, centerId, tags, viewIds, onCenter, onDetails, onEdit } = props;
  const shown = useShownName();
  const kin = new Kin(around);
  const center = kin.byId.get(centerId);
  if (!center) return null;
  const keep = (id: string) => id !== centerId && kin.byId.has(id) && (!viewIds || viewIds.has(id));
  const people = (ids: string[]) => ids.filter(keep).map((id) => kin.byId.get(id)!);
  const statusOf = (a: string, b: string): SpouseStatus => {
    for (const l of around.links) if (l.kind === "spouse" && ((l.a === a && l.b === b) || (l.a === b && l.b === a))) return l.status;
    return "CURRENT";
  };

  const parents = people(kin.parentsOf(centerId));
  const siblings = people(kin.siblingsOf(centerId)).sort(byAge);
  const spouses = people(kin.spousesOf(centerId)).sort(byAge);
  const children = people(kin.childrenOf(centerId)).sort(byAge);
  const otherParent = (child: string) => kin.parentsOf(child).find((p) => p !== centerId);
  const marriages = spouses.map((spouse) => ({
    spouse,
    status: statusOf(centerId, spouse.id),
    children: children.filter((c) => otherParent(c.id) === spouse.id),
  }));
  const married = new Set(spouses.map((s) => s.id));
  const otherChildren = children.filter((c) => !married.has(otherParent(c.id) ?? ""));
  const spousesOf = (id: string) => people(kin.spousesOf(id));
  const row = { tags, onCenter, onDetails };
  const nobody = parents.length + siblings.length + spouses.length + children.length === 0;

  return (
    <div data-testid="focus-tree" className="mx-auto flex w-full max-w-md flex-col px-3 pt-3 pb-24">
      {parents.length > 0 && (
        <section aria-label="Parents">
          <h2 className="card-title">Parents</h2>
          <ul className="grid grid-cols-2 gap-2">
            {parents.map((p) => (
              <li key={p.id}>
                <Tile person={p} {...row} />
              </li>
            ))}
          </ul>
          <Stem />
        </section>
      )}

      <section aria-label="Selected person" className="rounded-2xl border border-brand bg-surface p-4 shadow-card ring-2 ring-brand">
        <div className="flex items-center gap-3">
          <Avatar gender={center.gender} size="h-16 w-16" profilePhotoId={center.profilePhotoId} />
          <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
            <h2 className="text-xl leading-tight font-semibold break-words">{shown(center.fullName)}</h2>
            <Chips person={center} tag={tags.get(center.id)} />
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => onDetails(center.id)} className="btn">
            <IconEye size={18} />
            Details
          </button>
          <button type="button" onClick={() => onEdit(center.id)} className="btn">
            Edit
          </button>
        </div>
      </section>

      {siblings.length > 0 && (
        <section aria-label="Brothers and sisters" className="mt-4">
          <h2 className="card-title">Brothers and sisters ({siblings.length})</h2>
          <ul className="-mx-3 flex snap-x gap-2 overflow-x-auto px-3 pb-2">
            {siblings.map((s) => (
              <li key={s.id} className="w-36 shrink-0 snap-start">
                <Tile person={s} {...row} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {marriages.map(({ spouse, status, children }) => (
        <section key={spouse.id} aria-label={`Marriage to ${spouse.fullName}`} data-testid="marriage" className="mt-2">
          <Stem />
          <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-ink-2">
            {status === "CURRENT" ? (
              <span aria-hidden="true" className="text-lg leading-none text-[#e11d48]">
                {"♥︎"}
              </span>
            ) : null}
            {status === "CURRENT" ? (spouse.gender === "FEMALE" ? "Wife" : "Husband") : status === "DIVORCED" ? "Divorced" : "Widowed"}
          </p>
          <Row person={spouse} {...row} />
          <Children list={children} spousesOf={spousesOf} {...row} />
        </section>
      ))}

      {otherChildren.length > 0 && (
        <section aria-label="Children" className="mt-2">
          <Stem />
          <Children list={otherChildren} spousesOf={spousesOf} {...row} heading />
        </section>
      )}

      {nobody && <p className="mt-6 text-center text-ink-2">No relatives added yet. Use "Add person" or Edit to add them.</p>}
    </div>
  );
}

type RowProps = {
  tags: ReadonlyMap<string, string>;
  onCenter: (id: string) => void;
  onDetails: (id: string) => void;
};

/** The short vertical line joining one generation to the next. */
function Stem() {
  return <span aria-hidden="true" className="mx-auto block h-4 w-0.5 bg-[var(--edge)]" />;
}

function Chips({ person, tag }: { person: TreePerson; tag: string | undefined }) {
  return (
    <span className="flex flex-wrap items-center gap-1">
      <span data-testid="node-line" className="chip">
        {person.nodeLine}
      </span>
      {tag && (
        <span data-testid="node-tag" className="rounded-full bg-brand-soft px-2 text-xs leading-5 font-semibold text-ink">
          {tag}
        </span>
      )}
    </span>
  );
}

/** A child's list, under the marriage they were born to, each with their own husband or wife. */
function Children(props: RowProps & { list: TreePerson[]; spousesOf: (id: string) => TreePerson[]; heading?: boolean }) {
  const { list, spousesOf, heading, ...row } = props;
  const shown = useShownName();
  if (list.length === 0) return null;
  return (
    <div className="mt-2 ml-4 border-l-2 border-[var(--edge)] pl-3">
      <h3 className="mb-1 text-sm font-semibold text-ink-2">{heading ? `Children (${list.length})` : `Their children (${list.length})`}</h3>
      <ul className="flex flex-col gap-2">
        {list.map((c) => (
          <li key={c.id}>
            <Row person={c} {...row} below={spousesOf(c.id).map((s) => `♥︎ ${shown(s.fullName)}`).join(", ")} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One relative as a full-width row: tap to centre on them, the eye opens their details. */
function Row({ person, tags, onCenter, onDetails, below }: RowProps & { person: TreePerson; below?: string }) {
  const name = useShownName()(person.fullName);
  return (
    <div
      data-testid="focus-person"
      className={`flex items-center gap-1 rounded-xl border border-line border-l-4 bg-surface py-1 pr-1 pl-2 shadow-card ${
        person.gender === "FEMALE" ? "border-l-female" : "border-l-male"
      }`}
    >
      <button type="button" onClick={() => onCenter(person.id)} aria-label={`Show the family of ${name}`} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 text-left">
        <Avatar gender={person.gender} size="h-10 w-10" profilePhotoId={person.profilePhotoId} decorative />
        <span className="flex min-w-0 flex-col items-start gap-0.5">
          <span className="line-clamp-2 font-semibold break-words">{name}</span>
          <Chips person={person} tag={tags.get(person.id)} />
          {below && <span className="line-clamp-1 text-xs text-ink-2">{below}</span>}
        </span>
      </button>
      <button type="button" onClick={() => onDetails(person.id)} aria-label={`Details of ${name}`} className="btn btn-quiet h-11 w-11 shrink-0 px-0">
        <IconEye />
      </button>
    </div>
  );
}

/** One relative as a small card, for parents and for brothers and sisters. */
function Tile({ person, tags, onCenter, onDetails }: RowProps & { person: TreePerson }) {
  const name = useShownName()(person.fullName);
  return (
    <div data-testid="focus-person" className="relative h-full overflow-hidden rounded-xl border border-line bg-surface shadow-card">
      <div className={`h-1 w-full ${person.gender === "FEMALE" ? "bg-female" : "bg-male"}`} />
      <button type="button" onClick={() => onCenter(person.id)} aria-label={`Show the family of ${name}`} className="flex w-full flex-col items-center gap-1 px-2 pt-2 pb-2 text-center">
        <Avatar gender={person.gender} size="h-11 w-11" profilePhotoId={person.profilePhotoId} decorative />
        <span className="line-clamp-2 min-h-10 text-sm leading-5 font-semibold break-words">{name}</span>
        <Chips person={person} tag={tags.get(person.id)} />
      </button>
      <button type="button" onClick={() => onDetails(person.id)} aria-label={`Details of ${name}`} className="absolute top-1 right-0 flex h-11 w-11 items-center justify-center text-ink-2">
        <IconEye size={18} />
      </button>
    </div>
  );
}
