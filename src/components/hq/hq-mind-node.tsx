"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { MindNodeData } from "@/lib/layout-mindmap";
import { cn } from "@/lib/utils";

const KIND_ACCENT: Record<MindNodeData["kind"], string> = {
  hq: "var(--hq-brass)",
  hub: "var(--hq-brass)",
  now: "#7eb8a8",
  shop: "#c17b5a",
  creative: "#c9a0b4",
  startup: "#8aa4c8",
  research: "#8aa4c8",
  telegram: "#9a9a8c",
  vault: "#c17b5a",
  todo: "rgba(243,235,224,0.55)",
  life: "#7eb8a8",
  memory: "#a8a090",
  projects: "#8aa4c8",
  inbox: "#9a9a8c",
  skills: "#a8a090",
  pending: "#c17b5a",
};

export function HqMindNode({ data, selected }: NodeProps) {
  const d = data as MindNodeData;
  const accent = KIND_ACCENT[d.kind] ?? "var(--hq-brass)";
  const isHq = d.kind === "hq";

  const inner = (
    <div
      className={cn(
        "flex h-full w-full flex-col justify-center px-3 py-2 text-left transition-shadow",
        isHq
          ? "rounded-full border-2 bg-[var(--hq-panel)]/90"
          : d.isHub
            ? "rounded-md border bg-[var(--hq-panel)]/85"
            : "rounded-sm border border-[var(--hq-line)] bg-[var(--hq-ink)]/80",
        selected && "ring-2 ring-[var(--hq-brass)]/60",
      )}
      style={{
        borderColor: accent,
        boxShadow: isHq
          ? `0 0 28px ${accent}33`
          : d.isHub
            ? `0 0 16px ${accent}22`
            : undefined,
      }}
    >
      <span
        className={cn(
          "leading-tight text-[var(--hq-cream)]",
          isHq
            ? "font-[family-name:var(--font-hq-display)] text-center text-lg tracking-[0.12em] uppercase"
            : d.isHub
              ? "font-[family-name:var(--font-hq-display)] text-[15px]"
              : "text-[12px]",
        )}
        style={isHq || d.isHub ? { color: accent } : undefined}
      >
        {d.label}
      </span>
      {d.detail && d.isHub && !isHq && (
        <span className="mt-0.5 line-clamp-1 text-[10px] text-[var(--hq-muted)]">
          {d.detail}
        </span>
      )}
    </div>
  );

  return (
    <>
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2 !w-2 !border-0 !bg-[var(--hq-brass)]"
      />
      {d.href ? (
        <a href={d.href} className="block h-full w-full no-underline">
          {inner}
        </a>
      ) : (
        inner
      )}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2 !w-2 !border-0 !bg-[var(--hq-brass)]"
      />
    </>
  );
}
