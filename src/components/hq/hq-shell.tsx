import { Separator } from "@/components/ui/separator";
import { MapHero } from "@/components/hq/map-hero";
import { SectionNav } from "@/components/hq/section-nav";
import { SearchPanel } from "@/components/hq/search-panel";
import { AgentPanel } from "@/components/hq/agent-panel";
import type { HqSnapshot, VaultNote } from "@/lib/hq-types";
import { Badge } from "@/components/ui/badge";
import { cn, stripMarkdownLight } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { AREA_META } from "@/lib/vault-areas";

function EmptyState({ message }: { message: string }) {
  return <p className="text-[var(--hq-muted)] italic">{message}</p>;
}

function ErrorBanner({ errors }: { errors: string[] }) {
  if (errors.length === 0) return null;
  return (
    <div
      role="alert"
      className="border border-[var(--hq-warn)]/40 bg-[var(--hq-warn)]/10 px-4 py-3 text-sm text-[var(--hq-cream)]"
    >
      <p className="font-medium text-[var(--hq-warn)]">Some note files are missing</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-[var(--hq-muted)]">
        {errors.map((error) => (
          <li key={error}>{error}</li>
        ))}
      </ul>
      <p className="mt-2 text-[var(--hq-muted)]">
        Run <code className="text-[var(--hq-brass)]">npm run sync</code> after notes
        are available, or set <code className="text-[var(--hq-brass)]">VAULT_PATH</code>{" "}
        to your basic-memory root.
      </p>
    </div>
  );
}

function NoteCard({ note }: { note: VaultNote }) {
  const secondary = note.areas.filter((a) => a !== note.primaryArea);
  return (
    <article
      id={`note-${encodeURIComponent(note.id)}`}
      className="scroll-mt-24 border-b border-[var(--hq-line)] py-6"
    >
      <div className="flex flex-wrap items-baseline gap-2">
        <h3 className="font-[family-name:var(--font-hq-display)] text-xl text-[var(--hq-cream)]">
          {note.title}
        </h3>
        <span className="font-mono text-[10px] text-[var(--hq-muted)]">{note.path}</span>
      </div>
      {secondary.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {secondary.map((a) => (
            <Badge
              key={a}
              variant="outline"
              className="border-[var(--hq-line)] text-[10px] uppercase tracking-wider text-[var(--hq-brass)]"
            >
              also {AREA_META[a]?.label ?? a}
            </Badge>
          ))}
        </div>
      )}
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[var(--hq-fog)]">
        {stripMarkdownLight(note.excerpt)}
      </p>
      <pre className="mt-4 max-h-64 overflow-auto whitespace-pre-wrap border-l border-[var(--hq-brass)]/40 pl-4 font-[family-name:var(--font-hq-sans)] text-[13px] leading-relaxed text-[var(--hq-cream)]/90">
        {stripMarkdownLight(note.body.replace(/^#\s+.+\n+/, "").slice(0, 1600))}
        {note.body.length > 1600 ? "…" : ""}
      </pre>
    </article>
  );
}

export function HqShell({ snapshot }: { snapshot: HqSnapshot }) {
  return (
    <div className="hq-root relative min-h-screen text-[var(--hq-cream)]">
      <div className="hq-atmosphere" aria-hidden />
      <div className="hq-grain" aria-hidden />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <a
          href="#map"
          className="font-[family-name:var(--font-hq-display)] text-lg tracking-[0.18em] uppercase text-[var(--hq-brass)]"
        >
          3ab8oor
        </a>
        <SectionNav className="hidden md:flex" />
        <a
          href="#search"
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "border-[var(--hq-line)] bg-transparent text-[var(--hq-cream)] hover:bg-[var(--hq-panel)] hover:text-[var(--hq-cream)]",
          )}
        >
          Search
        </a>
      </header>

      <main className="relative z-10">
        <MapHero snapshot={snapshot} />

        <div className="mx-auto w-full max-w-6xl space-y-24 px-5 pb-28 sm:px-8">
          <div className="md:hidden">
            <SectionNav />
          </div>

          <ErrorBanner errors={snapshot.errors} />

          <SearchPanel snapshot={snapshot} />

          <div id="browse" className="scroll-mt-20 space-y-20">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-[var(--hq-brass)]">
                Browse
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-hq-display)] text-3xl sm:text-4xl">
                Areas of life
              </h2>
              <p className="mt-2 max-w-2xl text-[var(--hq-fog)]">
                Vault folders and intersecting hubs — a note can show up in more than
                one area. Same wires as the map.
              </p>
              {snapshot.areas.length > 0 && (
                <nav
                  aria-label="Browse areas"
                  className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm text-[var(--hq-muted)]"
                >
                  {snapshot.areas.map((area) => (
                    <a
                      key={area.id}
                      href={`#browse-${area.id}`}
                      className="hover:text-[var(--hq-brass)]"
                    >
                      {area.label}
                      <span className="ml-1 text-[var(--hq-muted)]/70">
                        ({area.notes.length})
                      </span>
                    </a>
                  ))}
                </nav>
              )}
            </div>

            {snapshot.areas.length === 0 ? (
              <EmptyState message="No vault notes loaded yet." />
            ) : (
              snapshot.areas.map((area) => (
                <section
                  key={area.id}
                  id={`browse-${area.id}`}
                  className="scroll-mt-20"
                >
                  <p className="text-xs uppercase tracking-[0.22em] text-[var(--hq-brass)]">
                    {area.label}
                  </p>
                  <h2 className="mt-2 font-[family-name:var(--font-hq-display)] text-3xl sm:text-4xl">
                    {area.label}
                  </h2>
                  <p className="mt-2 max-w-2xl text-[var(--hq-fog)]">{area.description}</p>
                  <Separator className="my-8 bg-[var(--hq-line)]" />

                  {area.id === "now" && snapshot.nowPriorities.length > 0 && (
                    <div className="mb-10 grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
                      <ol className="space-y-4">
                        {snapshot.nowPriorities.map((item, i) => (
                          <li key={item} className="flex gap-4">
                            <span className="font-[family-name:var(--font-hq-display)] text-2xl text-[var(--hq-brass)]">
                              {String(i + 1).padStart(2, "0")}
                            </span>
                            <p className="pt-1 text-[15px] leading-relaxed text-[var(--hq-cream)]">
                              {stripMarkdownLight(item)}
                            </p>
                          </li>
                        ))}
                      </ol>
                      <div className="border-l border-[var(--hq-line)] pl-6">
                        <h3 className="font-[family-name:var(--font-hq-display)] text-xl">
                          Open loops
                        </h3>
                        {snapshot.nowOpenLoops.length === 0 ? (
                          <EmptyState message="No open loops." />
                        ) : (
                          <ul className="mt-4 space-y-3">
                            {snapshot.nowOpenLoops.map((loop) => (
                              <li
                                key={loop}
                                className="text-[15px] leading-relaxed text-[var(--hq-fog)]"
                              >
                                {stripMarkdownLight(loop)}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  )}

                  {area.notes.length === 0 ? (
                    <EmptyState message={`No notes in ${area.label}.`} />
                  ) : (
                    <div>
                      {area.notes.map((note) => (
                        <NoteCard key={`${area.id}-${note.id}`} note={note} />
                      ))}
                    </div>
                  )}
                </section>
              ))
            )}

            {snapshot.vaultItems.length > 0 && (
              <section id="browse-pending-queue" className="scroll-mt-20">
                <p className="text-xs uppercase tracking-[0.22em] text-[var(--hq-muted)]">
                  Queue log
                </p>
                <h2 className="mt-2 font-[family-name:var(--font-hq-display)] text-2xl">
                  Pending vault history
                </h2>
                <ul className="mt-6 divide-y divide-[var(--hq-line)]">
                  {snapshot.vaultItems.map((item) => (
                    <li
                      key={item.id}
                      className="grid gap-2 py-4 sm:grid-cols-[7rem_1fr]"
                    >
                      <div className="text-xs uppercase tracking-[0.18em] text-[var(--hq-muted)]">
                        <div>{item.source}</div>
                        <div className="mt-1 text-[var(--hq-brass)]">{item.status}</div>
                      </div>
                      <div>
                        <p className="font-[family-name:var(--font-hq-display)] text-lg">
                          {item.title}
                        </p>
                        <p className="text-sm text-[var(--hq-muted)]">{item.target}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <AgentPanel />
        </div>
      </main>

      <footer className="relative z-10 border-t border-[var(--hq-line)] px-5 py-8 text-sm text-[var(--hq-muted)] sm:px-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span>3ab8oor · personal notes — search · browse · map · agent</span>
          <span className="font-mono text-xs break-all">
            {snapshot.dataMode}: {snapshot.sourceRoot}
          </span>
        </div>
      </footer>
    </div>
  );
}
