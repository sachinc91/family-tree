import { useMemo } from "react";
import dagre from "@dagrejs/dagre";
import {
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
import { byAge } from "./treeView.ts";

const NODE_WIDTH = 180;
const NODE_HEIGHT = 150;

type PersonNodeData = {
  person: TreePerson;
  isExpanded: boolean;
  onToggle: (id: string) => void;
  onViewDetails: (id: string) => void;
};
type PersonNode = Node<PersonNodeData, "person">;

/** The default avatar (6.2); gender avatars and profile photos come with UOW-18. */
function Avatar({ gender }: { gender: string }) {
  return (
    <svg role="img" aria-label="Avatar" viewBox="0 0 40 40" className="h-12 w-12 rounded-full bg-gray-200">
      <circle cx="20" cy="15" r="7" className={gender === "FEMALE" ? "fill-rose-300" : "fill-sky-300"} />
      <path d="M6 36c2-8 8-11 14-11s12 3 14 11" className={gender === "FEMALE" ? "fill-rose-300" : "fill-sky-300"} />
    </svg>
  );
}

/**
 * One node (6.2): photo or avatar, full name, the 6.2 line, the expand/collapse button (6.3)
 * and "View details" (6.4). Only the two buttons do anything; clicking elsewhere on the
 * node does nothing (6.4). Every value is shown as plain text (1.9).
 */
function PersonCard({ data }: NodeProps<PersonNode>) {
  const { person, isExpanded, onToggle, onViewDetails } = data;
  return (
    <div
      role="group"
      aria-label={person.fullName}
      data-testid="tree-node"
      className="flex w-[180px] flex-col items-center gap-1 rounded border bg-white p-2 text-center shadow-sm"
    >
      <Handle type="target" position={Position.Top} isConnectable={false} className="!opacity-0" />
      <Avatar gender={person.gender} />
      <span className="font-medium break-words">{person.fullName}</span>
      <span data-testid="node-line" className="text-sm text-gray-600">
        {person.nodeLine}
      </span>
      <div className="flex gap-1">
        {/* 6.3: "−" while this node shows its relatives, "+" otherwise; the center starts expanded (6.3.5). */}
        <button
          type="button"
          aria-label={isExpanded ? "Collapse" : "Expand"}
          aria-expanded={isExpanded}
          onClick={() => onToggle(person.id)}
          className="nodrag min-h-11 min-w-11 rounded border"
        >
          {isExpanded ? "−" : "+"}
        </button>
        <button type="button" onClick={() => onViewDetails(person.id)} className="nodrag min-h-11 rounded border px-2">
          View details
        </button>
      </div>
      <Handle type="source" position={Position.Bottom} isConnectable={false} className="!opacity-0" />
    </div>
  );
}

const nodeTypes = { person: PersonCard };

/** Lay the people out by generation (dagre): parents above children, spouses side by side. */
function layout(
  shown: Around,
  centerId: string,
  expanded: ReadonlySet<string>,
  onToggle: (id: string) => void,
  onViewDetails: (id: string) => void,
) {
  // 6.6.5: dagre keeps the order nodes are added in when nothing crosses, so adding them
  // oldest first (no date last, then by name) draws siblings and children left to right so.
  const around: Around = { people: [...shown.people].sort(byAge), links: shown.links };
  const graph = new dagre.graphlib.Graph();
  graph.setGraph({ rankdir: "TB", nodesep: 40, ranksep: 80 });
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
      data: { person, isExpanded: expanded.has(person.id), onToggle, onViewDetails },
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
          type: "smoothstep",
          ariaLabel: `${name(l.parentId)} is the ${l.role} of ${name(l.childId)}`,
          selectable: false,
        }
      : {
          id: `spouse-${l.a}-${l.b}`,
          source: l.a,
          target: l.b,
          type: "straight",
          style: { strokeDasharray: l.status === "CURRENT" ? undefined : "6 4" },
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
  onToggle: (id: string) => void;
  onViewDetails: (id: string) => void;
}) {
  const { around, centerId, expanded, onToggle, onViewDetails } = props;
  const { nodes, edges } = useMemo(
    () => layout(around, centerId, expanded, onToggle, onViewDetails),
    [around, centerId, expanded, onToggle, onViewDetails],
  );
  return (
    <section aria-label="Family tree" className="absolute inset-0">
      <ReactFlowProvider>
        {/* 6.1: on load, the view fits the center person alone at normal size, which puts them in the middle. */}
        <ReactFlow
          fitView
          fitViewOptions={{ nodes: [{ id: centerId }], minZoom: 1, maxZoom: 1 }}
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
        />
      </ReactFlowProvider>
    </section>
  );
}
