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
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { HqMindNode } from "@/components/hq/hq-mind-node";
import { toFlowElements, type MindNodeData } from "@/lib/layout-mindmap";
import type { GraphEdge, GraphNode } from "@/lib/hq-types";
import { cn } from "@/lib/utils";

const nodeTypes = { hqMind: HqMindNode };

type Props = {
  nodes: GraphNode[];
  edges: GraphEdge[];
  className?: string;
  emptyMessage?: string;
};

function MindMapInner({ nodes: graphNodes, edges: graphEdges }: Props) {
  const initial = useMemo(
    () => toFlowElements({ nodes: graphNodes, edges: graphEdges }),
    [graphNodes, graphEdges],
  );
  const [nodes, setNodes, onNodesChange] = useNodesState(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initial.edges);
  const { fitView } = useReactFlow();

  useEffect(() => {
    const next = toFlowElements({ nodes: graphNodes, edges: graphEdges });
    setNodes(next.nodes);
    setEdges(next.edges);
    const t = window.setTimeout(() => fitView({ padding: 0.18, duration: 400 }), 80);
    return () => window.clearTimeout(t);
  }, [graphNodes, graphEdges, setNodes, setEdges, fitView]);

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node<MindNodeData>) => {
      const href = node.data.href;
      if (href?.startsWith("#")) {
        document.querySelector(href)?.scrollIntoView({ behavior: "smooth" });
      }
    },
    [],
  );

  if (graphNodes.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-[var(--hq-muted)]">
        No mind-map nodes yet — add notes so relationships can wire up.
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
      fitViewOptions={{ padding: 0.18 }}
      minZoom={0.25}
      maxZoom={1.75}
      proOptions={{ hideAttribution: true }}
      colorMode="dark"
      className="hq-react-flow"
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
        className="pointer-events-none max-w-[min(100%,20rem)] rounded-md border border-[var(--hq-line)] bg-[var(--hq-ink)]/75 px-3 py-2 backdrop-blur-sm"
      >
        <p className="font-[family-name:var(--font-hq-display)] text-xs uppercase tracking-[0.2em] text-[var(--hq-brass)]">
          Mind map
        </p>
        <p className="mt-1 text-[11px] leading-snug text-[var(--hq-muted)]">
          Multi-hub notes · intersect / link / shared wires · click to browse
        </p>
      </Panel>
    </ReactFlow>
  );
}

export function MindMapCanvas(props: Props) {
  return (
    <div className={cn("h-full w-full", props.className)}>
      <ReactFlowProvider>
        <MindMapInner {...props} />
      </ReactFlowProvider>
    </div>
  );
}
