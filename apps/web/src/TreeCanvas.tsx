import { useMemo } from "react";
import dagre from "@dagrejs/dagre";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  Position,
  ReactFlow,
  ReactFlowProvider,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { Around, TreePerson } from "./api.ts";
import { Avatar } from "./Avatar.tsx";
import { IconEye } from "./Icons.tsx";
import { byAge } from "./treeView.ts";

const NODE_WIDTH = 200;
const NODE_HEIGHT = 196;

type PersonNodeData = {
  person: TreePerson;
  isCenter: boolean;
  isExpanded: boolean;
  isLoading: boolean;
  onToggle: (id: string) => void;
  onViewDetails: (id: string) => void;
};
type PersonNode = Node<PersonNodeData, "person">;

/**
 * One node (6.2): photo or avatar, full name, the 6.2 line, the expand/collapse button (6.3)
 * and "View details" (6.4). Only the two buttons do anything; clicking elsewhere on the
 * node does nothing (6.4). Every value is shown as plain text (1.9).
 */
function PersonCard({ data }: NodeProps<PersonNode>) {
  const { person, isCenter, isExpanded, isLoading, onToggle, onViewDetails } = data;
  const female = person.gender === "FEMALE";
  return (
    <div
      role="group"
      aria-label={person.fullName}
      data-testid="tree-node"
      className={`flex w-[200px] flex-col items-center gap-1.5 overflow-hidden rounded-2xl border bg-surface pb-3 text-center shadow-card ${
        isCenter ? "border-brand ring-2 ring-brand" : "border-line"
      }`}
    >
      <Handle id="t" type="target" position={Position.Top} isConnectable={false} className="!opacity-0" />
      <Handle id="l" type="target" position={Position.Left} isConnectable={false} className="!opacity-0" />
      <Handle id="r" type="source" position={Position.Right} isConnectable={false} className="!opacity-0" />
      {/* The coloured edge is a cue only; the gender is also shown by the avatar. */}
      <div className={`h-1.5 w-full ${female ? "bg-female" : "bg-male"}`} />
      <div className="mt-1.5">
        <Avatar gender={person.gender} size="h-14 w-14" profilePhotoId={person.profilePhotoId} />
      </div>
      <span className="px-3 leading-tight font-semibold break-words">{person.fullName}</span>
      <span data-testid="node-line" className="chip">
        {person.nodeLine}
      </span>
      {/* "nopan": without it a press on a button also starts dragging the canvas, and React Flow
          then swallows the click if the mouse moves even 2px before it is released. */}
      <div className="nopan mt-1 flex items-center gap-2">
        {/* 6.3: "−" while this node shows its relatives, "+" otherwise; the center starts expanded (6.3.5). */}
        <button
          type="button"
          aria-label={isExpanded ? "Collapse" : "Expand"}
          aria-expanded={isExpanded}
          aria-busy={isLoading}
          onClick={() => onToggle(person.id)}
          className={`nodrag btn min-w-11 rounded-full px-0 text-lg leading-none ${isLoading ? "animate-pulse" : ""}`}
        >
          {isExpanded ? "−" : "+"}
        </button>
        <button type="button" onClick={() => onViewDetails(person.id)} className="nodrag btn btn-small">
          <IconEye size={16} />
          View details
        </button>
      </div>
      <Handle id="b" type="source" position={Position.Bottom} isConnectable={false} className="!opacity-0" />
    </div>
  );
}

const nodeTypes = { person: PersonCard };

/** Lay the people out by generation (dagre): parents above children, spouses side by side. */
function layout(
  shown: Around,
  centerId: string,
  expanded: ReadonlySet<string>,
  loading: ReadonlySet<string>,
  onToggle: (id: string) => void,
  onViewDetails: (id: string) => void,
) {
  // 6.6.5: dagre keeps the order nodes are added in when nothing crosses, so adding them
  // oldest first (no date last, then by name) draws siblings and children left to right so.
  const around: Around = { people: [...shown.people].sort(byAge), links: shown.links };
  const graph = new dagre.graphlib.Graph();
  graph.setGraph({ rankdir: "TB", nodesep: 36, ranksep: 64 });
  graph.setDefaultEdgeLabel(() => ({}));
  for (const p of around.people) graph.setNode(p.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  // dagre lays out the parent links only: it can't keep two nodes on one row (minlen 0
  // crashes it), so spouses are put side by side afterwards.
  for (const l of around.links) {
    if (l.kind === "parent") graph.setEdge(l.parentId, l.childId);
  }
  dagre.layout(graph);

  const at = new Map(around.people.map((p) => [p.id, { x: graph.node(p.id).x, y: graph.node(p.id).y }]));
  // 6.6.5: dagre doesn't promise to keep the order nodes were added in, so put each set of
  // children of the same parents into their own left-to-right slots, oldest first.
  const parentsOf = new Map<string, string[]>();
  for (const l of around.links) {
    if (l.kind === "parent") parentsOf.set(l.childId, [...(parentsOf.get(l.childId) ?? []), l.parentId].sort());
  }
  const groups = new Map<string, TreePerson[]>();
  for (const p of around.people) {
    const key = parentsOf.get(p.id)?.join("|");
    if (key) groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const slots = group.map((p) => at.get(p.id)!.x).sort((x, y) => x - y);
    [...group].sort(byAge).forEach((p, i) => (at.get(p.id)!.x = slots[i]!));
  }
  const hasParentLink = (id: string) => around.links.some((l) => l.kind === "parent" && (l.parentId === id || l.childId === id));
  for (const l of around.links) {
    if (l.kind !== "spouse") continue;
    const a = at.get(l.a)!;
    const b = at.get(l.b)!;
    if (a.y === b.y) continue;
    // Move the spouse whose row isn't fixed by a parent link (never the center) onto the
    // partner's row, to the right of everyone already on that row.
    const moveB = l.b !== centerId && (!hasParentLink(l.b) || l.a === centerId);
    const [moving, partner] = moveB ? [b, a] : [a, b];
    const rowRight = Math.max(...[...at.values()].filter((p) => p !== moving && p.y === partner.y).map((p) => p.x));
    moving.y = partner.y;
    moving.x = rowRight + NODE_WIDTH + 40;
  }

  const byId = new Map(around.people.map((p) => [p.id, p]));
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
        onToggle,
        onViewDetails,
      },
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
          // 8.2: a spouse line is labelled with the status of the marriage
          label: l.status === "CURRENT" ? "Current" : l.status === "DIVORCED" ? "Divorced" : "Widowed",
          labelStyle: { fontSize: 11, fontWeight: 600, fill: "var(--ink-2)" },
          labelBgStyle: { fill: "var(--surface)", fillOpacity: 0.95 },
          labelBgPadding: [6, 3] as [number, number],
          labelBgBorderRadius: 8,
          style: { strokeDasharray: l.status === "CURRENT" ? undefined : "6 5" },
          ariaLabel: `${name(l.a)} and ${name(l.b)} are spouses`,
          selectable: false,
        },
  );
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
}) {
  const { around, centerId, expanded, loading, onToggle, onViewDetails } = props;
  const { nodes, edges } = useMemo(
    () => layout(around, centerId, expanded, loading, onToggle, onViewDetails),
    [around, centerId, expanded, loading, onToggle, onViewDetails],
  );
  return (
    <section aria-label="Family tree" className="absolute inset-0">
      <ReactFlowProvider>
        {/* 6.1: on load, the view fits the center person alone at a set zoom, which puts them in the middle. */}
        <ReactFlow
          fitView
          fitViewOptions={{ nodes: [{ id: centerId }], minZoom: 0.85, maxZoom: 0.85 }}
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          panOnDrag
          zoomOnPinch
          minZoom={0.2}
          maxZoom={2}
          colorMode="system"
        >
          <Background variant={BackgroundVariant.Dots} gap={22} size={1.4} color="var(--line-strong)" />
          <Controls showInteractive={false} position="bottom-right" />
        </ReactFlow>
      </ReactFlowProvider>
    </section>
  );
}
