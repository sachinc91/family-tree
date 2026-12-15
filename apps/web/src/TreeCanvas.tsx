import { useMemo, type CSSProperties } from "react";
import dagre from "@dagrejs/dagre";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  useStore,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { Around, TreePerson } from "./api.ts";
import { Avatar } from "./Avatar.tsx";
import { IconEye, IconTarget } from "./Icons.tsx";
import { useShownName } from "./language.tsx";
import { byAge } from "./treeView.ts";

const NODE_WIDTH = 200;
/** Every card is exactly this tall, so the lines meet it where the layout expects. */
const NODE_HEIGHT = 236;

type PersonNodeData = {
  person: TreePerson;
  isCenter: boolean;
  isExpanded: boolean;
  isLoading: boolean;
  /**
   * Owner, 2026-12-15: a married woman has no expand/collapse button, because her husband's card
   * brings in their marriage and children. Her own birth family is one tap away through "Show
   * their family". The person the tree is centred on always keeps hers.
   */
  canToggle: boolean;
  /** 6.3.8: whether expanding them would bring anyone new onto the screen. */
  hasMore: boolean;
  /** 6.3.9: "Brother-in-law", "Married in", "née Chinchwade"…; empty for most. */
  tag: string | undefined;
  onToggle: (id: string) => void;
  onViewDetails: (id: string) => void;
  onCenter: (id: string) => void;
  /** 8.5: on a phone, a zoomed-out card shows only the name, and a tap zooms in on it. */
  phone: boolean;
};
type PersonNode = Node<PersonNodeData, "person">;

/**
 * One node (6.2): photo or avatar, full name, the 6.2 line, the expand/collapse button (6.3)
 * and "View details" (6.4). Only the two buttons do anything; clicking elsewhere on the
 * node does nothing (6.4). Every value is shown as plain text (1.9).
 */
function PersonCard({ data, positionAbsoluteX, positionAbsoluteY }: NodeProps<PersonNode>) {
  const { person, isCenter, isExpanded, isLoading, hasMore, tag, onToggle, onViewDetails, onCenter, canToggle } = data;
  const female = person.gender === "FEMALE";
  const name = useShownName()(person.fullName);
  // Re-renders only when the zoom crosses the line, not on every zoom step.
  const far = useStore((s) => data.phone && s.transform[2] < FAR_ZOOM);
  const flow = useReactFlow();
  if (far) {
    return (
      <button
        type="button"
        data-testid="tree-node"
        aria-label={`Zoom in on ${name}`}
        onClick={() => void flow.setCenter(positionAbsoluteX + NODE_WIDTH / 2, positionAbsoluteY + NODE_HEIGHT / 2, { zoom: 0.8, duration: 300 })}
        style={{ width: NODE_WIDTH, height: NODE_HEIGHT, pointerEvents: "all" }}
        className={`relative flex flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl border-4 bg-surface px-3 text-center ${
          isCenter ? "border-brand" : female ? "border-female" : "border-male"
        }`}
      >
        <Handles />
        <span className="line-clamp-3 text-3xl leading-tight font-bold break-words">{name}</span>
        {tag && <span className="line-clamp-1 text-xl font-semibold text-ink-2">{tag}</span>}
      </button>
    );
  }
  return (
    <div
      role="group"
      aria-label={name}
      data-testid="tree-node"
      style={{ width: NODE_WIDTH, height: NODE_HEIGHT }}
      className={`relative flex flex-col items-center gap-1 overflow-hidden rounded-2xl border bg-surface pb-3 text-center shadow-card ${
        isCenter ? "border-brand ring-2 ring-brand" : "border-line"
      }`}
    >
      <Handles />
      {/* The coloured edge is a cue only; the gender is also shown by the avatar. */}
      <div className={`h-1.5 w-full ${female ? "bg-female" : "bg-male"}`} />
      {/* Centers the tree on this person, keeping the view; in the Relationship view this
          changes whose point of view it is (6.3.9). */}
      {!isCenter && (
        <button
          type="button"
          aria-label="Show their family"
          title="Show their family"
          onClick={() => onCenter(person.id)}
          className="nopan nodrag absolute top-3 right-2 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <IconTarget size={18} />
        </button>
      )}
      <div className="mt-1.5">
        <Avatar gender={person.gender} size="h-14 w-14" profilePhotoId={person.profilePhotoId} />
      </div>
      {/* Room for two lines whether the name needs them or not; a longer one ends in "…". */}
      <span title={name} className="flex h-12 w-full shrink-0 items-center justify-center px-3">
        <span className="line-clamp-2 leading-normal font-semibold break-words">{name}</span>
      </span>
      <span data-testid="node-line" className="chip">
        {person.nodeLine}
      </span>
      {/* Always the same height, so every card stays the same size. */}
      <span className="flex h-5 items-center">
        {tag && (
          <span
            data-testid="node-tag"
            className={`rounded-full px-2 text-xs leading-5 font-semibold ${
              isCenter ? "bg-brand text-on-brand" : tag === "Married in" ? "bg-female-soft text-ink" : "bg-brand-soft text-ink"
            }`}
          >
            {tag}
          </span>
        )}
      </span>
      {/* "nopan": without it a press on a button also starts dragging the canvas, and React Flow
          then swallows the click if the mouse moves even 2px before it is released. */}
      <div className="nopan mt-auto flex items-center gap-2">
        {/* 6.3: "−" while this node shows its relatives, "+" otherwise; the center starts expanded (6.3.5). */}
        {/* 6.3.8: dimmed when everyone they would show is already on screen. It still works. */}
        {canToggle && (
          <button
            type="button"
            aria-label={isExpanded ? "Collapse" : "Expand"}
            aria-expanded={isExpanded}
            aria-busy={isLoading}
            title={!isExpanded && !hasMore ? "No one more to show" : undefined}
            onClick={() => onToggle(person.id)}
            className={`nodrag btn min-w-11 rounded-full px-0 text-lg leading-none ${isLoading ? "animate-pulse" : ""} ${
              !isExpanded && !hasMore ? "opacity-40" : ""
            }`}
          >
            {isExpanded ? "−" : "+"}
          </button>
        )}
        <button type="button" onClick={() => onViewDetails(person.id)} className="nodrag btn btn-small">
          <IconEye size={16} />
          View details
        </button>

      </div>
    </div>
  );
}

/** Below this zoom a phone shows the simple card (8.5). */
const FAR_ZOOM = 0.5;

/** Where the lines meet a card: every card has the same ones, so the lines don't move. */
function Handles() {
  return (
    <>
      <Handle id="t" type="target" position={Position.Top} isConnectable={false} className="!opacity-0" />
      <Handle id="l" type="target" position={Position.Left} isConnectable={false} className="!opacity-0" />
      <Handle id="r" type="source" position={Position.Right} isConnectable={false} className="!opacity-0" />
      <Handle id="sr" type="source" position={Position.Right} isConnectable={false} className="!opacity-0" style={{ top: "88%" }} />
      <Handle id="sl" type="target" position={Position.Left} isConnectable={false} className="!opacity-0" style={{ top: "88%" }} />
      <Handle id="b" type="source" position={Position.Bottom} isConnectable={false} className="!opacity-0" />
    </>
  );
}

const nodeTypes = { person: PersonCard };

const SIBLING_GAP = 36;
/** The straight piece a parent line always has at each end. */
const LINE_STUB = 8;
/** Room between husband and wife for the marriage line and its label. */
const COUPLE_GAP = 72;

/**
 * The people who are drawn side by side: everyone joined by spouse links, in left-to-right
 * order. A husband is left of his wife; someone with two spouses stands between them.
 */
function couples(around: Around): TreePerson[][] {
  const byId = new Map(around.people.map((p) => [p.id, p]));
  const spousesOf = new Map<string, TreePerson[]>(around.people.map((p) => [p.id, []]));
  for (const l of around.links) {
    if (l.kind !== "spouse") continue;
    spousesOf.get(l.a)!.push(byId.get(l.b)!);
    spousesOf.get(l.b)!.push(byId.get(l.a)!);
  }
  const placed = new Set<string>();
  const units: TreePerson[][] = [];
  for (const first of around.people) {
    if (placed.has(first.id)) continue;
    const members = new Set([first]);
    for (const m of members) for (const s of spousesOf.get(m.id)!) members.add(s);
    // Start from whoever has the most spouses, then add each one's spouses next to them.
    const [hub, ...rest] = [...members].sort(
      (a, b) =>
        spousesOf.get(b.id)!.length - spousesOf.get(a.id)!.length || Number(a.gender === "FEMALE") - Number(b.gender === "FEMALE"),
    );
    const unit = [hub!];
    placed.add(hub!.id);
    for (let i = 0; i < rest.length + 1; i++) {
      for (const member of [...unit]) {
        const waiting = spousesOf.get(member.id)!.filter((s) => !placed.has(s.id)).sort(byAge);
        waiting.forEach((spouse, n) => {
          // The first of two or more goes on the left, the others on the right.
          const left = waiting.length > 1 && n === 0;
          unit.splice(unit.indexOf(member) + (left ? 0 : 1), 0, spouse);
          placed.add(spouse.id);
        });
      }
    }
    units.push(unit);
  }
  return units;
}

/** Lay the people out by generation (dagre): parents above children, spouses side by side. */
function layout(
  shown: Around,
  centerId: string,
  expanded: ReadonlySet<string>,
  loading: ReadonlySet<string>,
  tags: ReadonlyMap<string, string>,
  onToggle: (id: string) => void,
  onViewDetails: (id: string) => void,
  onCenter: (id: string) => void,
  phone: boolean,
) {
  // 6.6.5: dagre keeps the order nodes are added in when nothing crosses, so adding them
  // oldest first (no date last, then by name) draws siblings and children left to right so.
  const around: Around = { people: [...shown.people].sort(byAge), links: shown.links };
  // dagre can't keep two nodes on one row, so each couple is given to it as one wide node.
  const units = couples(around);
  const unitOf = new Map(units.flatMap((unit, i) => unit.map((p) => [p.id, String(i)] as const)));
  const widthOf = (unit: TreePerson[]) => unit.length * NODE_WIDTH + (unit.length - 1) * COUPLE_GAP;
  const graph = new dagre.graphlib.Graph();
  graph.setGraph({ rankdir: "TB", nodesep: SIBLING_GAP, ranksep: 64 });
  graph.setDefaultEdgeLabel(() => ({}));
  units.forEach((unit, i) => graph.setNode(String(i), { width: widthOf(unit), height: NODE_HEIGHT }));
  for (const l of around.links) {
    if (l.kind !== "parent") continue;
    const from = unitOf.get(l.parentId)!;
    const to = unitOf.get(l.childId)!;
    if (from !== to) graph.setEdge(from, to);
  }
  dagre.layout(graph);

  const boxes = units.map((unit, i) => {
    const { x, y } = graph.node(String(i));
    return { unit, y, left: x - widthOf(unit) / 2, width: widthOf(unit) };
  });
  // 6.6.5: dagre doesn't promise to keep the order nodes were added in, so put each set of
  // children of the same parents into their own places in the row, oldest first.
  const parentsOf = new Map<string, string[]>();
  for (const l of around.links) {
    if (l.kind === "parent") parentsOf.set(l.childId, [...(parentsOf.get(l.childId) ?? []), l.parentId].sort());
  }
  const siblings = new Map<string, TreePerson[]>();
  for (const p of around.people) {
    const key = parentsOf.get(p.id)?.join("|");
    if (key) siblings.set(key, [...(siblings.get(key) ?? []), p]);
  }
  for (const y of new Set(boxes.map((b) => b.y))) {
    const row = boxes.filter((b) => b.y === y).sort((a, b) => a.left - b.left);
    const lefts = row.map((b) => b.left);
    for (const group of siblings.values()) {
      // "around.people" is oldest first, so "group" is too.
      const theirs = [...new Set(group.map((p) => row.find((b) => b.unit.includes(p))))].filter((b) => b !== undefined);
      const places = theirs.map((b) => row.indexOf(b)).sort((a, b) => a - b);
      places.forEach((place, i) => (row[place] = theirs[i]!));
    }
    // Couples differ in width, so the row is packed again without overlaps.
    let free = -Infinity;
    row.forEach((b, i) => {
      b.left = Math.max(lefts[i]!, free);
      free = b.left + b.width + SIBLING_GAP;
    });
  }
  const at = new Map(
    boxes.flatMap((b) => b.unit.map((p, i) => [p.id, { x: b.left + i * (NODE_WIDTH + COUPLE_GAP) + NODE_WIDTH / 2, y: b.y }] as const)),
  );

  // Families whose children share a row turn their lines at different heights, so that one
  // family's line never runs into another's and reads as the same parents.
  const families = new Map<number, string[]>();
  for (const [id, parents] of [...parentsOf].sort(([a], [b]) => at.get(a)!.x - at.get(b)!.x)) {
    const row = families.get(at.get(id)!.y) ?? [];
    const key = parents.join("|");
    if (!row.includes(key)) families.set(at.get(id)!.y, [...row, key]);
  }
  /** Where along a parent line it turns sideways, as React Flow's 0-to-1 "stepPosition". */
  const turnAt = (parentId: string, childId: string) => {
    const row = families.get(at.get(childId)!.y)!;
    const aboveChild = row.length === 1 ? 32 : 14 + (36 * row.indexOf(parentsOf.get(childId)!.join("|"))) / (row.length - 1);
    const height = at.get(childId)!.y - at.get(parentId)!.y - NODE_HEIGHT;
    return (height - aboveChild - LINE_STUB) / (height - 2 * LINE_STUB);
  };

  const byId = new Map(around.people.map((p) => [p.id, p]));
  // Everyone with a husband or wife on screen, whatever the marriage's status.
  const married = new Set(around.links.flatMap((l) => (l.kind === "spouse" ? [l.a, l.b] : [])));
  const nodes: PersonNode[] = around.people.map((person) => {
    const { x, y } = at.get(person.id)!;
    return {
      id: person.id,
      type: "person",
      position: { x: x - NODE_WIDTH / 2, y: y - NODE_HEIGHT / 2 },
      data: {
        person,
        isCenter: person.id === centerId,
        isExpanded: expanded.has(person.id),
        isLoading: loading.has(person.id),
        hasMore: person.relativeIds.some((id) => !byId.has(id)),
        canToggle: person.id === centerId || person.gender !== "FEMALE" || !married.has(person.id),
        tag: tags.get(person.id),
        onToggle,
        onViewDetails,
        onCenter,
        phone,
      },
      // 8.5: every card is the same size, so a phone tells React Flow at once; it can then skip
      // drawing the off-screen cards, instead of drawing them all first to measure them.
      ...(phone && { width: NODE_WIDTH, height: NODE_HEIGHT }),
      selectable: false,
      connectable: false,
      // React Flow turns pointer events off on nodes that can't be dragged or selected, which
      // would make the two buttons unclickable.
      style: { pointerEvents: "all" as const },
    };
  });
  const name = (id: string) => byId.get(id)?.fullName ?? "";
  const edges: Edge[] = around.links.map((l) =>
    l.kind === "parent"
      ? {
          id: `parent-${l.parentId}-${l.childId}`,
          source: l.parentId,
          target: l.childId,
          sourceHandle: "b", // a parent line runs from the parent's bottom to the child's top
          targetHandle: "t",
          type: "smoothstep",
          pathOptions: { offset: LINE_STUB, stepPosition: turnAt(l.parentId, l.childId) },
          ariaLabel: `${name(l.parentId)} is the ${l.role} of ${name(l.childId)}`,
          selectable: false,
        }
      : {
          id: `spouse-${l.a}-${l.b}`,
          // drawn from the left card's right side to the right card's left side
          source: at.get(l.a)!.x <= at.get(l.b)!.x ? l.a : l.b,
          target: at.get(l.a)!.x <= at.get(l.b)!.x ? l.b : l.a,
          sourceHandle: "r",
          targetHandle: "l",
          type: "straight",
          className: "spouse",
          // 8.1: a current marriage shows a heart, an ended one says how it ended. The U+FE0E
          // after the heart stops phones drawing it as an emoji, which would ignore the colour.
          label: l.status === "CURRENT" ? "\u2665\uFE0E" : l.status === "DIVORCED" ? "Divorced" : "Widowed",
          labelStyle:
            l.status === "CURRENT" ? { fontSize: 24, fill: "#e11d48" } : { fontSize: 11, fontWeight: 600, fill: "var(--ink-2)" },
          labelBgStyle: { fill: "var(--surface)", fillOpacity: 0.95 },
          labelBgPadding: [6, 3] as [number, number],
          labelBgBorderRadius: l.status === "CURRENT" ? 16 : 8,
          style: { strokeDasharray: l.status === "CURRENT" ? undefined : "6 5" },
          ariaLabel: `${name(l.a)} and ${name(l.b)} are spouses`,
          selectable: false,
        },
  );
  // 6.3.9: brothers and sisters (the same parents on screen) are also joined to each other by a
  // dotted line low on their cards, so a sibling reads differently from a child or a spouse.
  for (const group of siblings.values()) {
    const row = [...group].sort((a, b) => at.get(a.id)!.x - at.get(b.id)!.x);
    for (let i = 1; i < row.length; i++) {
      const [a, b] = [row[i - 1]!, row[i]!];
      if (at.get(a.id)!.y !== at.get(b.id)!.y) continue;
      edges.push({
        id: `sibling-${a.id}-${b.id}`,
        source: a.id,
        target: b.id,
        sourceHandle: "sr",
        targetHandle: "sl",
        type: "straight",
        className: "sibling",
        zIndex: -1,
        ariaLabel: `${name(a.id)} and ${name(b.id)} are siblings`,
        selectable: false,
      });
    }
  }
  return { nodes, edges };
}

/**
 * The tree canvas (6.1): the people around the center, dragged with a finger or mouse and
 * zoomed by pinching or scrolling. Nodes can't be dragged apart or connected by hand.
 */
export function TreeCanvas(props: {
  around: Around;
  centerId: string;
  expanded: ReadonlySet<string>;
  /** Expanded nodes whose relatives are still on their way. */
  loading: ReadonlySet<string>;
  onToggle: (id: string) => void;
  onViewDetails: (id: string) => void;
  onCenter: (id: string) => void;
  tags: ReadonlyMap<string, string>;
  /** After "Expand all" the view fits everyone instead of the center alone. */
  fitAll: boolean;
  /** 8.5: the phone layout. Desktop leaves it out and nothing changes there. */
  phone?: boolean;
}) {
  const { around, centerId, expanded, loading, onToggle, onViewDetails, onCenter, tags, fitAll, phone = false } = props;
  const { nodes, edges } = useMemo(
    () => layout(around, centerId, expanded, loading, tags, onToggle, onViewDetails, onCenter, phone),
    [around, centerId, expanded, loading, tags, onToggle, onViewDetails, onCenter, phone],
  );
  // 8.5: a phone opens on the person with their husband or wife, fitted to the screen width.
  const besideCenter = useMemo(
    () => [centerId, ...around.links.flatMap((l) => (l.kind === "spouse" && (l.a === centerId || l.b === centerId) ? [l.a === centerId ? l.b : l.a] : []))],
    [around, centerId],
  );
  // After "Expand all" the whole family is far too wide for a phone, so it opens on the same
  // people, zoomed out to the name-only cards; the fit button shows everyone.
  const phoneFit = { nodes: besideCenter.map((id) => ({ id })), ...(fitAll ? { minZoom: 0.35, maxZoom: 0.35 } : { maxZoom: 0.85, minZoom: 0.3 }), padding: 0.06 };
  return (
    <section aria-label="Family tree" className="absolute inset-0">
      <ReactFlowProvider>
        {/* 6.1: on load, the view fits the center person alone at a set zoom, which puts them in the middle. */}
        <ReactFlow
          fitView
          // After Expand all, the view and expand buttons are laid over the top of the canvas, so the
          // fitted tree starts below them.
          fitViewOptions={phone ? phoneFit : fitAll ? { maxZoom: 0.85, padding: { top: "96px", bottom: "24px", left: "24px", right: "24px" } } : { nodes: [{ id: centerId }], minZoom: 0.85, maxZoom: 0.85 }}
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          panOnDrag
          zoomOnPinch
          minZoom={phone ? 0.05 : 0.2}
          // 8.5: a phone draws only the cards on screen, so a large family stays quick.
          onlyRenderVisibleElements={phone}
          maxZoom={2}
          colorMode="system"
        >
          <Background variant={BackgroundVariant.Dots} gap={22} size={1.4} color="var(--line-strong)" />
          <Controls showInteractive={false} position="bottom-right" />
          <Legend />
        </ReactFlow>
      </ReactFlowProvider>
    </section>
  );
}

/** 6.3.9: what each kind of line means. */
function Legend() {
  const line = (style: CSSProperties) => <span aria-hidden="true" className="inline-block w-7 border-t-0" style={{ height: 0, ...style }} />;
  return (
    <aside
      aria-label="Line key"
      className="absolute bottom-3 left-3 z-10 hidden flex-col gap-1 rounded-lg border border-line bg-surface/95 px-3 py-2 text-xs text-ink-2 shadow-card sm:flex"
    >
      <span className="flex items-center gap-2">{line({ borderTop: "2px solid var(--edge)" })}Parent and child</span>
      <span className="flex items-center gap-2">{line({ borderTop: "3.5px solid var(--female)" })}Marriage</span>
      <span className="flex items-center gap-2">{line({ borderTop: "2px dotted var(--brand)" })}Brother or sister</span>
    </aside>
  );
}
