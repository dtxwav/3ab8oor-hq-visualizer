"use client";

import { useMemo, useState } from "react";
import { MindMapCanvas } from "@/components/hq/mind-map-canvas";
import { MarkmapPanel } from "@/components/hq/markmap-panel";
import { DataStatusBar } from "@/components/hq/data-status";
import type { HqSnapshot } from "@/lib/hq-types";
import { cn } from "@/lib/utils";

type View = "flow" | "markmap";

type Props = {
  snapshot: HqSnapshot;
};

export function MapHero({ snapshot }: Props) {
  const [view, setView] = useState<View>("flow");

  const markmapMd = useMemo(() => {
    const notes = snapshot.notesMarkdown?.trim();
    const state = snapshot.stateMarkdown?.trim();
    if (notes && state) {
      return `# 3ab8oor\n\n## Now\n\n${state}\n\n## Notes\n\n${notes}`;
    }
    return notes || state || "# 3ab8oor\n\n_No notes loaded yet._";
  }, [snapshot.notesMarkdown, snapshot.stateMarkdown]);

  const empty =
    snapshot.graph.nodes.length === 0 &&
    !snapshot.notesMarkdown &&
    !snapshot.stateMarkdown;

  return (
    <section
      id="map"
      className="relative flex min-h-[calc(100svh-4.5rem)] w-full flex-col"
    >
      <div className="hq-hero-plane absolute inset-0 -z-10" />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 pb-4 pt-2 sm:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-[family-name:var(--font-hq-display)] text-[clamp(2.4rem,8vw,4.5rem)] leading-[0.9] tracking-tight text-[var(--hq-cream)]">
              3ab8oor
            </p>
            <p className="mt-2 max-w-xl text-sm text-[var(--hq-fog)] sm:text-base">
              Personal notes — intersecting hubs (Shop, Creative, Someday, …).
              One note can wire to multiple areas. Search and browse the same
              vault.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ViewTab
              active={view === "flow"}
              onClick={() => setView("flow")}
              label="Map"
            />
            <ViewTab
              active={view === "markmap"}
              onClick={() => setView("markmap")}
              label="Outline"
            />
          </div>
        </div>
        <DataStatusBar snapshot={snapshot} />
        <p className="text-[11px] text-[var(--hq-muted)]">
          Map wires:{" "}
          <span className="text-[var(--hq-brass)]">intersect</span> = note in
          multiple areas ·{" "}
          <span className="text-[#7eb8a8]">now / link</span> = wikilinks ·{" "}
          <span className="text-[#c9a0b4]">shared</span> = co-membership
        </p>
      </div>

      <div className="relative z-10 mx-auto mb-6 h-[min(68vh,640px)] w-full max-w-6xl flex-1 overflow-hidden border border-[var(--hq-line)] bg-[var(--hq-ink)]/40 sm:mx-8 sm:mb-8 lg:mx-auto">
        {empty ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
            <p className="text-[var(--hq-warn)]">No notes to map yet</p>
            <p className="max-w-md text-sm text-[var(--hq-muted)]">
              Add notes or run <code className="text-[var(--hq-brass)]">npm run sync</code>{" "}
              so the mind map can wire areas and relationships.
            </p>
          </div>
        ) : view === "flow" ? (
          <MindMapCanvas
            nodes={snapshot.graph.nodes}
            edges={snapshot.graph.edges}
            className="h-full"
          />
        ) : (
          <MarkmapPanel
            markdown={markmapMd}
            title="Outline from notes + Now"
            className="h-full p-2 pt-8"
          />
        )}
      </div>
    </section>
  );
}

function ViewTab({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "border px-3 py-1.5 text-xs tracking-wide transition-colors",
        active
          ? "border-[var(--hq-brass)] bg-[var(--hq-brass)]/15 text-[var(--hq-brass)]"
          : "border-[var(--hq-line)] text-[var(--hq-muted)] hover:border-[var(--hq-brass)]/50 hover:text-[var(--hq-cream)]",
      )}
    >
      {label}
    </button>
  );
}
