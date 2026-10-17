"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  applyEdgeChanges,
  applyNodeChanges,
  useReactFlow,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { HqMindNode } from "@/components/hq/hq-mind-node";
import { toFlowElements, type MindNodeData } from "@/lib/layout-mindmap";
import type { GraphEdge, GraphNode } from "@/lib/hq-types";
import { cn } from "@/lib/utils";

const nodeTypes = { hqMind: HqMindNode };

export type MapSelectPayload = {
  noteId?: string;
  hubArea?: string;
};

type Props = {
  nodes: GraphNode[];
  edges: GraphEdge[];
  className?: string;
  onSelect?: (payload: MapSelectPayload) => void;
};

function parseHref(href?: string): MapSelectPayload | null {
  if (!href) return null;
  if (href.startsWith("#note-")) {
    try {
      return { noteId: decodeURIComponent(href.slice("#note-".length)) };
    } catch {
      return { noteId: href.slice("#note-".length) };
    }
  }
  if (href.startsWith("#browse-")) {
    const area = href.slice("#browse-".length);
    if (area && area !== "pending" && area !== "pending-queue") {
      return { hubArea: area };
    }
  }
  return null;
}

function MindMapInner({
  nodes: graphNodes,
  edges: graphEdges,
  onSelect,
}: Props) {
  const laidOut = useMemo(() => {
    try {
      return toFlowElements({ nodes: graphNodes, edges: graphEdges });
    } catch (error) {
      console.error("[mind-map] layout failed", error);
      return {
        nodes: [] as Node<MindNodeData>[],
        edges: [] as Edge[],
      };
    }
  }, [graphNodes, graphEdges]);

  const [nodes, setNodes] = useState<Node<MindNodeData>[]>(laidOut.nodes);
  const [edges, setEdges] = useState<Edge[]>(laidOut.edges);
  const { fitView } = useReactFlow();

  useEffect(() => {
    setNodes(laidOut.nodes);
    setEdges(laidOut.edges);
  }, [laidOut]);

  useEffect(() => {
    if (nodes.length === 0) return;
    const t = window.setTimeout(
      () => fitView({ padding: 0.14, duration: 350 }),
      100,
    );
    return () => window.clearTimeout(t);
  }, [nodes, fitView]);

  const onNodesChange = useCallback((changes: NodeChange<Node<MindNodeData>>[]) => {
    setNodes((nds) => applyNodeChanges(changes, nds));
  }, []);

  const onEdgesChange = useCallback((changes: EdgeChange<Edge>[]) => {
    setEdges((eds) => applyEdgeChanges(changes, eds));
  }, []);

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node<MindNodeData>) => {
      const payload = parseHref(node.data.href);
      if (payload) onSelect?.(payload);
    },
    [onSelect],
  );

  if (graphNodes.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-[var(--hq-muted)]">
        No map nodes — vault looks empty.
      </div>
    );
  }

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      nodeTypes={nodeTypes}
      onNodeClick={onNodeClick}
      fitView
      fitViewOptions={{ padding: 0.14 }}
      minZoom={0.2}
      maxZoom={2}
      nodesDraggable
      nodesConnectable={false}
      elementsSelectable
      proOptions={{ hideAttribution: true }}
      colorMode="dark"
      className="hq-react-flow h-full w-full"
      style={{ width: "100%", height: "100%" }}
    >
      <Background
        variant={BackgroundVariant.Dots}
        gap={22}
        size={1}
        color="rgba(243,235,224,0.08)"
      />
      <Controls
        showInteractive={false}
        className="!overflow-hidden !rounded-md !border ![border-color:var(--hq-line)] ![background:var(--hq-panel)]"
      />
      <MiniMap
        nodeStrokeWidth={2}
        pannable
        zoomable
        className="!overflow-hidden !rounded-md !border ![border-color:var(--hq-line)] ![background:rgba(11,18,16,0.9)]"
        maskColor="rgba(11,18,16,0.55)"
        nodeColor={(n) => {
          const kind = (n.data as MindNodeData | undefined)?.kind;
          switch (kind) {
            case "hq":
              return "#c9a45a";
            case "shop":
            case "vault":
            case "pending":
              return "#c17b5a";
            case "creative":
              return "#c9a0b4";
            case "startup":
            case "research":
            case "projects":
              return "#8aa4c8";
            case "telegram":
            case "inbox":
              return "#9a9a8c";
            case "now":
            case "life":
              return "#7eb8a8";
            case "memory":
            case "skills":
              return "#a8a090";
            default:
              return "#8f877a";
          }
        }}
      />
      <Panel
        position="top-left"
        className="pointer-events-none max-w-[min(100%,18rem)] rounded-md border border-[var(--hq-line)] bg-[var(--hq-ink)]/75 px-3 py-2 backdrop-blur-sm"
      >
        <p className="font-[family-name:var(--font-hq-display)] text-xs uppercase tracking-[0.2em] text-[var(--hq-brass)]">
          Map
        </p>
        <p className="mt-1 text-[11px] leading-snug text-[var(--hq-muted)]">
          {nodes.length} nodes · {edges.length} wires · click a note
        </p>
      </Panel>
    </ReactFlow>
  );
}

export function MindMapCanvas(props: Props) {
  return (
    <div className={cn("relative h-full w-full min-h-0", props.className)}>
      <ReactFlowProvider>
        <MindMapInner {...props} />
      </ReactFlowProvider>
    </div>
  );
}
