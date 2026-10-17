"use client";

import { useMemo, useState } from "react";
import type { VaultNote } from "@/lib/hq-types";
import { AREA_META } from "@/lib/vault-areas";
import { cn, stripMarkdownLight } from "@/lib/utils";
import { ChevronRight, FileText, Folder } from "lucide-react";

type FolderNode = {
  name: string;
  path: string;
  children: FolderNode[];
  notes: VaultNote[];
};

function buildFolderTree(notes: VaultNote[]): FolderNode {
  const root: FolderNode = { name: "vault", path: "", children: [], notes: [] };

  for (const note of notes) {
    const parts = note.path.split("/");
    let cursor = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const name = parts[i];
      const path = parts.slice(0, i + 1).join("/");
      let child = cursor.children.find((c) => c.name === name);
      if (!child) {
        child = { name, path, children: [], notes: [] };
        cursor.children.push(child);
      }
      cursor = child;
    }
    cursor.notes.push(note);
  }

  const sortNode = (node: FolderNode) => {
    node.children.sort((a, b) => a.name.localeCompare(b.name));
    node.notes.sort((a, b) => a.title.localeCompare(b.title));
    node.children.forEach(sortNode);
  };
  sortNode(root);
  return root;
}

type Props = {
  notes: VaultNote[];
  selectedId: string | null;
  onSelectNote: (noteId: string) => void;
};

export function BrowsePanel({ notes, selectedId, onSelectNote }: Props) {
  const tree = useMemo(() => buildFolderTree(notes), [notes]);
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    for (const child of tree.children) initial.add(child.path);
    return initial;
  });

  const selected = notes.find((n) => n.id === selectedId) ?? null;

  const toggle = (path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  return (
    <div className="flex h-full min-h-0 w-full overflow-hidden">
      <aside className="flex w-[min(100%,18rem)] shrink-0 flex-col border-r border-[var(--hq-line)] bg-[var(--hq-panel)]/40">
        <div className="border-b border-[var(--hq-line)] px-3 py-2">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--hq-brass)]">
            Folders
          </p>
          <p className="mt-0.5 text-xs text-[var(--hq-muted)]">
            {notes.length} notes
          </p>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-1 py-2">
          {tree.children.length === 0 && tree.notes.length === 0 ? (
            <p className="px-2 text-sm text-[var(--hq-muted)]">No notes.</p>
          ) : (
            <FolderBranch
              node={tree}
              depth={0}
              expanded={expanded}
              selectedId={selectedId}
              onToggle={toggle}
              onSelectNote={onSelectNote}
              hideRoot
            />
          )}
        </div>
      </aside>

      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        {selected ? (
          <NoteReader note={selected} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
            <p className="text-[var(--hq-fog)]">Select a note in the tree</p>
            <p className="text-sm text-[var(--hq-muted)]">
              Folders on the left · note opens here
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function FolderBranch({
  node,
  depth,
  expanded,
  selectedId,
  onToggle,
  onSelectNote,
  hideRoot,
}: {
  node: FolderNode;
  depth: number;
  expanded: Set<string>;
  selectedId: string | null;
  onToggle: (path: string) => void;
  onSelectNote: (noteId: string) => void;
  hideRoot?: boolean;
}) {
  const isRoot = hideRoot && depth === 0;
  const isOpen = isRoot || expanded.has(node.path) || node.path === "";

  return (
    <div>
      {!isRoot && node.path !== "" && (
        <button
          type="button"
          onClick={() => onToggle(node.path)}
          className="flex w-full items-center gap-1 rounded px-2 py-1 text-left text-sm text-[var(--hq-cream)] hover:bg-[var(--hq-panel)]"
          style={{ paddingLeft: `${0.5 + depth * 0.65}rem` }}
        >
          <ChevronRight
            className={cn(
              "size-3.5 shrink-0 text-[var(--hq-muted)] transition-transform",
              isOpen && "rotate-90",
            )}
          />
          <Folder className="size-3.5 shrink-0 text-[var(--hq-brass)]" />
          <span className="truncate">{node.name}</span>
          <span className="ml-auto font-mono text-[10px] text-[var(--hq-muted)]">
            {node.notes.length +
              node.children.reduce((n, c) => n + countNotes(c), 0)}
          </span>
        </button>
      )}

      {isOpen && (
        <div>
          {node.children.map((child) => (
            <FolderBranch
              key={child.path}
              node={child}
              depth={isRoot ? 0 : depth + 1}
              expanded={expanded}
              selectedId={selectedId}
              onToggle={onToggle}
              onSelectNote={onSelectNote}
            />
          ))}
          {node.notes.map((note) => (
            <button
              key={note.id}
              type="button"
              onClick={() => onSelectNote(note.id)}
              className={cn(
                "flex w-full items-center gap-1.5 rounded px-2 py-1 text-left text-sm hover:bg-[var(--hq-panel)]",
                selectedId === note.id
                  ? "bg-[var(--hq-brass)]/15 text-[var(--hq-brass)]"
                  : "text-[var(--hq-fog)]",
              )}
              style={{
                paddingLeft: `${0.5 + (isRoot ? 0 : depth + 1) * 0.65 + 0.85}rem`,
              }}
            >
              <FileText className="size-3.5 shrink-0 opacity-70" />
              <span className="truncate">{note.title}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function countNotes(node: FolderNode): number {
  return (
    node.notes.length +
    node.children.reduce((sum, child) => sum + countNotes(child), 0)
  );
}

function NoteReader({ note }: { note: VaultNote }) {
  const secondary = note.areas.filter((a) => a !== note.primaryArea);
  const body = stripMarkdownLight(
    note.body.replace(/^#\s+.+\n+/, "").trim(),
  );

  return (
    <article className="mx-auto max-w-3xl px-5 py-6 sm:px-8">
      <p className="font-mono text-[11px] text-[var(--hq-muted)]">{note.path}</p>
      <h1 className="mt-2 font-[family-name:var(--font-hq-display)] text-3xl text-[var(--hq-cream)]">
        {note.title}
      </h1>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <span className="border border-[var(--hq-line)] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--hq-brass)]">
          {AREA_META[note.primaryArea]?.label ?? note.primaryArea}
        </span>
        {secondary.map((a) => (
          <span
            key={a}
            className="border border-[var(--hq-line)] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--hq-muted)]"
          >
            also {AREA_META[a]?.label ?? a}
          </span>
        ))}
      </div>
      <pre className="mt-8 whitespace-pre-wrap font-[family-name:var(--font-hq-sans)] text-[15px] leading-relaxed text-[var(--hq-fog)]">
        {body || "(empty)"}
      </pre>
    </article>
  );
}
