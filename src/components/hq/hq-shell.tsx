"use client";

import { useCallback, useState } from "react";
import Image from "next/image";
import { MindMapCanvas } from "@/components/hq/mind-map-canvas";
import { BrowsePanel } from "@/components/hq/browse-panel";
import { SearchPanel } from "@/components/hq/search-panel";
import { SummaryPanel } from "@/components/hq/summary-panel";
import { CalendarPanel } from "@/components/hq/calendar-panel";
import { AgentPanel } from "@/components/hq/agent-panel";
import { SectionNav, type NotesTab } from "@/components/hq/section-nav";
import type { HqSnapshot, LifeArea } from "@/lib/hq-types";

export function HqShell({ snapshot }: { snapshot: HqSnapshot }) {
  const [tab, setTab] = useState<NotesTab>("summary");
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);

  const openNote = useCallback((noteId: string) => {
    setSelectedNoteId(noteId);
    setTab("browse");
  }, []);

  const onMapNodeSelect = useCallback(
    (payload: { noteId?: string; hubArea?: string }) => {
      if (payload.noteId) {
        openNote(payload.noteId);
        return;
      }
      if (payload.hubArea) {
        const area = payload.hubArea as LifeArea;
        const match = snapshot.notes.find(
          (n) =>
            n.areas.includes(area) ||
            n.path.toLowerCase().startsWith(`${payload.hubArea}/`),
        );
        if (match) openNote(match.id);
        else setTab("browse");
      }
    },
    [openNote, snapshot.notes],
  );

  return (
    <div className="hq-root relative flex h-svh flex-col overflow-hidden text-[var(--hq-cream)]">
      <div className="hq-atmosphere" aria-hidden />
      <div className="hq-grain" aria-hidden />

      <header className="relative z-20 flex shrink-0 items-center gap-4 overflow-hidden border-b border-[var(--hq-line)] bg-[var(--hq-ink)]/85 px-4 py-2.5 backdrop-blur-sm sm:px-5">
        <div className="hq-brand-strip" aria-hidden />
        <div className="relative z-10 flex min-w-0 items-center gap-2.5">
          <Image
            src="/brand/3ab8oor-icon.jpg"
            alt=""
            width={36}
            height={36}
            priority
            className="size-9 shrink-0 rounded-full border border-[var(--hq-line)] object-cover shadow-sm"
          />
          <div className="min-w-0 leading-tight">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0">
              <span className="font-[family-name:var(--font-hq-display)] text-sm tracking-[0.14em] uppercase text-[var(--brand-yellow)]">
                3ab8oor
              </span>
              <span
                lang="ar"
                dir="rtl"
                className="font-[family-name:var(--font-hq-display)] text-sm text-[var(--brand-white)]"
              >
                عبقور
              </span>
            </div>
            <span className="hidden truncate font-mono text-[10px] text-[var(--hq-muted)] sm:inline">
              {snapshot.notes.length} notes
              {snapshot.usingLiveVault ? " · live" : ""}
            </span>
          </div>
        </div>
        <SectionNav active={tab} onChange={setTab} className="relative z-10 mx-auto" />
        <div className="hidden w-24 sm:block" aria-hidden />
      </header>

      <main className="relative z-10 min-h-0 flex-1">
        {tab === "summary" && (
          <SummaryPanel snapshot={snapshot} onOpenNote={openNote} />
        )}

        {tab === "calendar" && (
          <CalendarPanel snapshot={snapshot} onOpenNote={openNote} />
        )}

        {tab === "map" && (
          <div className="relative h-full w-full">
            <MindMapCanvas
              nodes={snapshot.graph.nodes}
              edges={snapshot.graph.edges}
              className="h-full"
              onSelect={onMapNodeSelect}
            />
            <div className="pointer-events-none absolute bottom-3 left-3 z-10 rounded border border-[var(--hq-line)] bg-[var(--hq-ink)]/80 px-2.5 py-1.5 text-[10px] text-[var(--hq-muted)] backdrop-blur-sm">
              <span className="text-[var(--brand-yellow)]">intersect</span>
              {" · "}
              <span className="text-[var(--brand-sky)]">now / link</span>
              {" · "}
              <span className="text-[var(--brand-red)]">shared</span>
              {" · pan / zoom / click"}
            </div>
          </div>
        )}

        {tab === "browse" && (
          <BrowsePanel
            notes={snapshot.notes}
            selectedId={selectedNoteId}
            onSelectNote={setSelectedNoteId}
          />
        )}

        {tab === "search" && (
          <SearchPanel snapshot={snapshot} onOpenNote={openNote} />
        )}

        {tab === "agent" && <AgentPanel />}
      </main>
    </div>
  );
}
