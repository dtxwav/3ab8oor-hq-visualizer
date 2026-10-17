"use client";

import { useMemo, useState } from "react";
import type { HqSnapshot, VaultNote } from "@/lib/hq-types";
import { AREA_META } from "@/lib/vault-areas";
import { stripMarkdownLight } from "@/lib/utils";

type Hit = {
  id: string;
  area: string;
  title: string;
  snippet: string;
  noteId: string;
  score: number;
};

function snippetAround(body: string, needle: string): string {
  const plain = stripMarkdownLight(body);
  const idx = plain.toLowerCase().indexOf(needle);
  if (idx < 0) return plain.slice(0, 180);
  const start = Math.max(0, idx - 40);
  const end = Math.min(plain.length, idx + needle.length + 120);
  return `${start > 0 ? "…" : ""}${plain.slice(start, end)}${end < plain.length ? "…" : ""}`;
}

function scoreNote(note: VaultNote, needle: string): Hit | null {
  const title = note.title.toLowerCase();
  const path = note.path.toLowerCase();
  const body = note.body.toLowerCase();
  const areas = note.areas.join(" ").toLowerCase();
  const tags = note.tags.join(" ").toLowerCase();

  let score = 0;
  if (title.includes(needle)) score += 8;
  if (path.includes(needle)) score += 5;
  if (tags.includes(needle)) score += 4;
  if (areas.includes(needle)) score += 2;
  if (body.includes(needle)) score += 1;
  if (score === 0) return null;

  const areaLabel = AREA_META[note.primaryArea]?.label ?? note.primaryArea;
  const extra =
    note.areas.length > 1
      ? ` · also ${note.areas
          .filter((a) => a !== note.primaryArea)
          .map((a) => AREA_META[a]?.label ?? a)
          .join(", ")}`
      : "";

  return {
    id: note.id,
    noteId: note.id,
    area: `${areaLabel}${extra}`,
    title: note.title,
    snippet: snippetAround(note.body, needle),
    score,
  };
}

type Props = {
  snapshot: HqSnapshot;
  onOpenNote: (noteId: string) => void;
};

export function SearchPanel({ snapshot, onOpenNote }: Props) {
  const [q, setQ] = useState("");

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    const hits: Hit[] = [];
    for (const note of snapshot.notes) {
      const hit = scoreNote(note, needle);
      if (hit) hits.push(hit);
    }
    return hits
      .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
      .slice(0, 40);
  }, [snapshot.notes, q]);

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-2xl flex-col px-5 py-6 sm:px-8">
      <label className="block shrink-0">
        <span className="sr-only">Search notes</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoFocus
          placeholder={`Search ${snapshot.notes.length} notes…`}
          className="w-full border border-[var(--hq-line)] bg-[var(--hq-ink)]/60 px-4 py-3 text-[15px] text-[var(--hq-cream)] placeholder:text-[var(--hq-muted)] focus:border-[var(--hq-brass)] focus:outline-none"
        />
      </label>

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
        {!q.trim() ? (
          <p className="text-sm text-[var(--hq-muted)]">
            Type to search titles, paths, tags, and note bodies.
          </p>
        ) : results.length === 0 ? (
          <p className="text-sm text-[var(--hq-muted)]">
            No matches for “{q.trim()}”.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--hq-line)]">
            {results.map((hit) => (
              <li key={hit.id}>
                <button
                  type="button"
                  onClick={() => onOpenNote(hit.noteId)}
                  className="group w-full py-4 text-left"
                >
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--hq-brass)]">
                      {hit.area}
                    </span>
                    <span className="font-[family-name:var(--font-hq-display)] text-lg text-[var(--hq-cream)] group-hover:text-[var(--hq-brass)]">
                      {hit.title}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-[var(--hq-fog)]">
                    {hit.snippet}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
