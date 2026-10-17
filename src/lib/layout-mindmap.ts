import dagre from "@dagrejs/dagre";
import type { Edge, Node } from "@xyflow/react";
import type { GraphEdge, GraphNode } from "@/lib/hq-types";

const NODE_W = 180;
const NODE_H = 64;
const HUB_W = 200;
const HUB_H = 72;
const HQ_W = 220;
const HQ_H = 80;

function sizeFor(kind: GraphNode["kind"]): { w: number; h: number } {
  if (kind === "hq") return { w: HQ_W, h: HQ_H };
  if (
    kind === "hub" ||
    kind === "shop" ||
    kind === "creative" ||
    kind === "startup" ||
    kind === "research" ||
    kind === "telegram" ||
    kind === "vault" ||
    kind === "now" ||
    kind === "life" ||
    kind === "memory" ||
    kind === "projects" ||
    kind === "inbox" ||
    kind === "skills" ||
    kind === "pending"
  ) {
    return { w: HUB_W, h: HUB_H };
  }
  return { w: NODE_W, h: NODE_H };
}

export type MindNodeData = {
  label: string;
  kind: GraphNode["kind"];
  detail?: string;
  href?: string;
  isHub: boolean;
};

export function toFlowElements(graph: {
  nodes: GraphNode[];
  edges: GraphEdge[];
}): { nodes: Node<MindNodeData>[]; edges: Edge[] } {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  // Tighter hub density (Knogra / React Flow mindmap demos) — still readable
  g.setGraph({
    rankdir: "TB",
    nodesep: 36,
    ranksep: 56,
    marginx: 28,
    marginy: 28,
  });

  for (const node of graph.nodes) {
    const { w, h } = sizeFor(node.kind);
    const isHub = node.id === "hq" || node.id.startsWith("hub-");
    g.setNode(node.id, {
      width: isHub ? Math.max(w, HUB_W) : w,
      height: isHub ? Math.max(h, HUB_H) : h,
    });
  }
  for (const edge of graph.edges) {
    g.setEdge(edge.from, edge.to);
  }

  dagre.layout(g);

  const nodes: Node<MindNodeData>[] = graph.nodes.map((node) => {
    const pos = g.node(node.id);
    const isHub = node.id === "hq" || node.id.startsWith("hub-");
    const { w, h } = sizeFor(node.kind);
    const width = isHub ? Math.max(w, HUB_W) : w;
    const height = isHub ? Math.max(h, HUB_H) : h;
    return {
      id: node.id,
      type: "hqMind",
      position: {
        x: (pos?.x ?? 0) - width / 2,
        y: (pos?.y ?? 0) - height / 2,
      },
      data: {
        label: node.label,
        kind: node.kind,
        detail: node.detail,
        href: node.href,
        isHub,
      },
      width,
      height,
      style: { width, height },
    };
  });

  // Soft intersecting wires — multi-hub / wikilink / shared membership
  const edges: Edge[] = graph.edges.map((edge, i) => {
    const kind = edge.label ?? "";
    const stroke =
      kind === "intersect"
        ? "rgba(201,164,90,0.55)"
        : kind === "link" || kind === "now"
          ? "rgba(126,184,168,0.55)"
          : kind === "shared"
            ? "rgba(201,160,180,0.45)"
            : kind === "priority"
              ? "rgba(201,164,90,0.4)"
              : "rgba(232,220,196,0.28)";
    const width =
      kind === "intersect" || kind === "link" || kind === "now" ? 1.85 : 1.25;
    return {
      id: `e-${edge.from}-${edge.to}-${i}`,
      source: edge.from,
      target: edge.to,
      label: edge.label,
      type: "default",
      animated: kind === "intersect" || kind === "link" || kind === "now",
      style: { stroke, strokeWidth: width },
      labelStyle: {
        fill: "rgba(201,164,90,0.95)",
        fontSize: 10,
        fontFamily: "var(--font-hq-sans), Georgia, serif",
      },
      labelBgStyle: {
        fill: "rgba(11,18,16,0.85)",
        fillOpacity: 0.9,
      },
      labelBgPadding: [4, 6] as [number, number],
      labelBgBorderRadius: 2,
    };
  });

  return { nodes, edges };
}
