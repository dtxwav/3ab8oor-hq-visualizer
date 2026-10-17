"use client";

import { useMemo, useState } from "react";
import type { HqSnapshot } from "@/lib/hq-types";
import { stripMarkdownLight } from "@/lib/utils";

type Hit = {
  id: string;
  area: string;
  title: string;
  snippet: string;
  href: string;
};

function buildCorpus(snapshot: HqSnapshot): Hit[] {
  const hits: Hit[] = [];

  for (const p of snapshot.nowPriorities) {
    hits.push({
      id: `now-p-${p}`,
      area: "Now",
      title: stripMarkdownLight(p).slice(0, 80),
      snippet: stripMarkdownLight(p),
      href: "#browse-now",
    });
  }
  for (const loop of snapshot.nowOpenLoops) {
    hits.push({
      id: `now-l-${loop}`,
      area: "Now",
      title: stripMarkdownLight(loop).slice(0, 80),
      snippet: stripMarkdownLight(loop),
      href: "#browse-now",
    });
  }
  for (const todo of snapshot.researchTodos) {
    hits.push({
      id: `research-${todo.text}`,
      area: "Research",
      title: todo.text,
      snippet: todo.text,
      href: "#browse-research",
    });
  }
  for (const doc of snapshot.researchDocs) {
    hits.push({
      id: `doc-${doc.slug}`,
      area: "Research",
      title: doc.title,
      snippet: stripMarkdownLight(doc.summary),
      href: "#browse-research",
    });
  }
  for (const item of snapshot.vaultItems) {
    hits.push({
      id: `vault-${item.id}`,
      area: item.source || "Vault",
      title: item.title,
      snippet: stripMarkdownLight(item.excerpt),
      href: "#browse-vault",
    });
  }
  if (snapshot.creativeThread) {
    hits.push({
      id: "creative",
      area: "Creative",
      title: snapshot.creativeThread.title,
      snippet: stripMarkdownLight(snapshot.creativeThread.summary),
      href: "#browse-creative",
    });
  }
  return hits;
}

export function SearchPanel({ snapshot }: { snapshot: HqSnapshot }) {
  const [q, setQ] = useState("");
  const corpus = useMemo(() => buildCorpus(snapshot), [snapshot]);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    return corpus
      .filter(
        (h) =>
          h.title.toLowerCase().includes(needle) ||
          h.snippet.toLowerCase().includes(needle) ||
          h.area.toLowerCase().includes(needle),
      )
      .slice(0, 24);
  }, [corpus, q]);

  return (
    <section id="search" className="scroll-mt-20">
      <p className="text-xs uppercase tracking-[0.22em] text-[var(--hq-brass)]">
        Search
      </p>
      <h2 className="mt-2 font-[family-name:var(--font-hq-display)] text-3xl sm:text-4xl">
        Find across notes
      </h2>
      <p className="mt-2 max-w-2xl text-[var(--hq-fog)]">
        Full-text over Now, areas, research, and pending vault items.
      </p>

      <label className="mt-8 block max-w-2xl">
        <span className="sr-only">Search notes</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Shop reminder, IRL skits, durability…"
          className="w-full border border-[var(--hq-line)] bg-[var(--hq-ink)]/60 px-4 py-3 text-[15px] text-[var(--hq-cream)] placeholder:text-[var(--hq-muted)] focus:border-[var(--hq-brass)] focus:outline-none"
        />
      </label>

      <div className="mt-6 max-w-2xl">
        {!q.trim() ? (
          <p className="text-sm text-[var(--hq-muted)]">
            Type to search {corpus.length} note fragments.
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
