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
  href: string;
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

  const areaLabel =
    AREA_META[note.primaryArea]?.label ?? note.primaryArea;
  const extra =
    note.areas.length > 1
      ? ` · also ${note.areas
          .filter((a) => a !== note.primaryArea)
          .map((a) => AREA_META[a]?.label ?? a)
          .join(", ")}`
      : "";

  return {
    id: note.id,
    area: `${areaLabel}${extra}`,
    title: note.title,
    snippet: snippetAround(note.body, needle),
    href: `#note-${encodeURIComponent(note.id)}`,
    score,
  };
}

export function SearchPanel({ snapshot }: { snapshot: HqSnapshot }) {
  const [q, setQ] = useState("");

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    const hits: Hit[] = [];
    for (const note of snapshot.notes) {
      const hit = scoreNote(note, needle);
      if (hit) hits.push(hit);
    }
    // Also pending queue titles if not already in notes
    for (const item of snapshot.vaultItems) {
      const blob = `${item.title} ${item.excerpt} ${item.target}`.toLowerCase();
      if (!blob.includes(needle)) continue;
      hits.push({
        id: `pending-${item.id}`,
        area: "Pending",
        title: item.title,
        snippet: stripMarkdownLight(item.excerpt).slice(0, 180),
        href: "#browse-pending",
        score: 3,
      });
    }
    return hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, 40);
  }, [snapshot.notes, snapshot.vaultItems, q]);

  return (
    <section id="search" className="scroll-mt-20">
      <p className="text-xs uppercase tracking-[0.22em] text-[var(--hq-brass)]">
        Search
      </p>
      <h2 className="mt-2 font-[family-name:var(--font-hq-display)] text-3xl sm:text-4xl">
        Find across notes
      </h2>
      <p className="mt-2 max-w-2xl text-[var(--hq-fog)]">
        Full-text over {snapshot.notes.length} vault notes
        {snapshot.usingLiveVault ? " (live vault)" : " (synced / seeded mirror)"}.
      </p>

      <label className="mt-8 block max-w-2xl">
        <span className="sr-only">Search notes</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="security-cam, IRL skits, someday, VST…"
          className="w-full border border-[var(--hq-line)] bg-[var(--hq-ink)]/60 px-4 py-3 text-[15px] text-[var(--hq-cream)] placeholder:text-[var(--hq-muted)] focus:border-[var(--hq-brass)] focus:outline-none"
        />
      </label>

      <div className="mt-6 max-w-2xl">
        {!q.trim() ? (
          <p className="text-sm text-[var(--hq-muted)]">
            Type to search titles, paths, tags, and note bodies.
          </p>
        ) : results.length === 0 ? (
          <p className="text-sm text-[var(--hq-muted)]">No matches for “{q.trim()}”.</p>
        ) : (
          <ul className="divide-y divide-[var(--hq-line)]">
            {results.map((hit) => (
              <li key={hit.id} className="py-4">
                <a href={hit.href} className="group block no-underline">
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
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
