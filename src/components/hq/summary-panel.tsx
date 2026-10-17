"use client";

import { useMemo, useState } from "react";
import type { HqSnapshot, VaultNote } from "@/lib/hq-types";
import { AREA_META, primaryAreaFromPath } from "@/lib/vault-areas";
import { cn, stripMarkdownLight } from "@/lib/utils";
import { ChevronDown, ChevronRight } from "lucide-react";

type FolderSection = {
  path: string;
  name: string;
  blurb: string;
  notes: VaultNote[];
  children: FolderSection[];
};

function sectionBlurb(folderPath: string, notes: VaultNote[]): string {
  const area = primaryAreaFromPath(
    folderPath ? `${folderPath}/_` : notes[0]?.path ?? "",
  );
  const meta = AREA_META[area];
  if (meta?.description) return meta.description;
  const titles = notes.slice(0, 3).map((n) => n.title);
  if (titles.length === 0) return "Empty folder";
  return `Includes ${titles.join(", ")}${notes.length > 3 ? "…" : ""}`;
}

function countNotes(section: FolderSection): number {
  return (
    section.notes.length +
    section.children.reduce((sum, child) => sum + countNotes(child), 0)
  );
}

function buildSections(notes: VaultNote[]): FolderSection[] {
  type Mutable = {
    path: string;
    name: string;
    notes: VaultNote[];
    children: Map<string, Mutable>;
  };

  const root: Mutable = {
    path: "",
    name: "vault",
    notes: [],
    children: new Map(),
  };

  for (const note of notes) {
    const parts = note.path.split("/");
    let cursor = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const name = parts[i];
      const path = parts.slice(0, i + 1).join("/");
      let child = cursor.children.get(name);
      if (!child) {
        child = { path, name, notes: [], children: new Map() };
        cursor.children.set(name, child);
      }
      cursor = child;
    }
    cursor.notes.push(note);
  }

  const toSection = (node: Mutable): FolderSection => {
    const childSections = Array.from(node.children.values())
      .map(toSection)
      .sort((a, b) => a.name.localeCompare(b.name));
    const directNotes = [...node.notes].sort((a, b) =>
      a.title.localeCompare(b.title),
    );
    const allNotes = [
      ...directNotes,
      ...childSections.flatMap((c) => collectNotes(c)),
    ];
    return {
      path: node.path,
      name: node.name,
      blurb: sectionBlurb(node.path, allNotes),
      notes: directNotes,
      children: childSections,
    };
  };

  const top = Array.from(root.children.values())
    .map(toSection)
    .sort((a, b) => a.name.localeCompare(b.name));

  if (root.notes.length > 0) {
    const rootNotes = [...root.notes].sort((a, b) =>
      a.title.localeCompare(b.title),
    );
    top.unshift({
      path: "",
      name: "Root",
      blurb: "Notes at the vault root",
      notes: rootNotes,
      children: [],
    });
  }

  return top;
}

function collectNotes(section: FolderSection): VaultNote[] {
  return [
    ...section.notes,
    ...section.children.flatMap((child) => collectNotes(child)),
  ];
}

function noteGist(note: VaultNote): string {
  const raw = note.excerpt?.trim() || "";
  const plain = stripMarkdownLight(raw).replace(/\s+/g, " ").trim();
  if (plain) return plain.length > 140 ? `${plain.slice(0, 137)}…` : plain;
  return "No summary yet";
}

type Props = {
  snapshot: HqSnapshot;
  onOpenNote: (noteId: string) => void;
};

export function SummaryPanel({ snapshot, onOpenNote }: Props) {
  const sections = useMemo(
    () => buildSections(snapshot.notes),
    [snapshot.notes],
  );
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());

  const toggle = (path: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  if (snapshot.errors.length > 0 && snapshot.notes.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
        <p className="text-[var(--hq-warn)]">Could not load vault</p>
        <p className="max-w-md text-sm text-[var(--hq-muted)]">
          {snapshot.errors[0]}
        </p>
      </div>
    );
  }

  if (snapshot.notes.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
        <p className="text-[var(--hq-fog)]">No notes in vault</p>
        <p className="text-sm text-[var(--hq-muted)]">
          {snapshot.sourceRoot || "Vault path unresolved"}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto h-full min-h-0 w-full max-w-3xl overflow-y-auto px-4 py-5 sm:px-8 sm:py-6">
      <header className="mb-5 border-b border-[var(--hq-line)] pb-4">
        <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--hq-brass)]">
          Overview
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-hq-display)] text-2xl text-[var(--hq-cream)] sm:text-3xl">
          Vault summary
        </h1>
        <p className="mt-1.5 text-sm text-[var(--hq-muted)]">
          {snapshot.notes.length} notes
          {snapshot.usingLiveVault ? " · live" : ` · ${snapshot.dataMode}`}
          {" · "}
          {sections.length} sections · click a note to open in Browse
        </p>
        {snapshot.errors.length > 0 && (
          <p className="mt-2 text-xs text-[var(--hq-warn)]">
            {snapshot.errors[0]}
          </p>
        )}
      </header>

      <div className="space-y-5 pb-10">
        {sections.map((section) => (
          <SectionBlock
            key={section.path || "root"}
            section={section}
            depth={0}
            collapsed={collapsed}
            onToggle={toggle}
            onOpenNote={onOpenNote}
          />
        ))}
      </div>
    </div>
  );
}

function SectionBlock({
  section,
  depth,
  collapsed,
  onToggle,
  onOpenNote,
}: {
  section: FolderSection;
  depth: number;
  collapsed: Set<string>;
  onToggle: (path: string) => void;
  onOpenNote: (noteId: string) => void;
}) {
  const key = section.path || "root";
  const isCollapsed = collapsed.has(key);
  const total = countNotes(section);

  return (
    <section className={cn(depth > 0 && "ml-3 border-l border-[var(--hq-line)] pl-3 sm:ml-4 sm:pl-4")}>
      <button
        type="button"
        onClick={() => onToggle(key)}
        className="flex w-full items-start gap-2 text-left"
      >
        <span className="mt-1 shrink-0 text-[var(--hq-muted)]">
          {isCollapsed ? (
            <ChevronRight className="size-3.5" />
          ) : (
            <ChevronDown className="size-3.5" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h2 className="font-[family-name:var(--font-hq-display)] text-lg text-[var(--hq-cream)]">
              {section.name}
            </h2>
            <span className="font-mono text-[10px] text-[var(--hq-muted)]">
              {total}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--hq-muted)]">{section.blurb}</p>
        </div>
      </button>

      {!isCollapsed && (
        <div className="mt-2 space-y-3">
          {section.notes.length > 0 && (
            <ul className="divide-y divide-[var(--hq-line)]">
              {section.notes.map((note) => (
                <li key={note.id}>
                  <button
                    type="button"
                    onClick={() => onOpenNote(note.id)}
                    className="group flex w-full flex-col gap-0.5 py-2 text-left sm:flex-row sm:items-baseline sm:gap-3"
                  >
                    <span className="shrink-0 text-sm text-[var(--hq-cream)] group-hover:text-[var(--hq-brass)] sm:w-[min(40%,14rem)] sm:truncate">
                      {note.title}
                    </span>
                    <span className="min-w-0 flex-1 text-xs leading-snug text-[var(--hq-fog)] sm:text-sm">
                      {noteGist(note)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {section.children.map((child) => (
            <SectionBlock
              key={child.path}
              section={child}
              depth={depth + 1}
              collapsed={collapsed}
              onToggle={onToggle}
              onOpenNote={onOpenNote}
            />
          ))}
        </div>
      )}
    </section>
  );
}
