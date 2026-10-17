import { Separator } from "@/components/ui/separator";
import { MapHero } from "@/components/hq/map-hero";
import { SectionNav } from "@/components/hq/section-nav";
import { SearchPanel } from "@/components/hq/search-panel";
import { AgentPanel } from "@/components/hq/agent-panel";
import type { HqSnapshot } from "@/lib/hq-types";
import { Badge } from "@/components/ui/badge";
import { cn, stripMarkdownLight } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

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
        are available, or set <code className="text-[var(--hq-brass)]">HQ_STORE_PATH</code>.
      </p>
    </div>
  );
}

export function HqShell({ snapshot }: { snapshot: HqSnapshot }) {
  const openResearch = snapshot.researchTodos.filter((t) => !t.done);
  const openCapture = snapshot.captureTodos.filter((t) => !t.done);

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

          <div id="browse" className="scroll-mt-20 space-y-24">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-[var(--hq-brass)]">
                Browse
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-hq-display)] text-3xl sm:text-4xl">
                Areas of life
              </h2>
              <p className="mt-2 max-w-2xl text-[var(--hq-fog)]">
                Now, research, vault, and creative — the same hubs wired on the map.
              </p>
            </div>

            <section id="browse-now" className="scroll-mt-20">
              <p className="text-xs uppercase tracking-[0.22em] text-[var(--hq-brass)]">
                Now
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-hq-display)] text-3xl sm:text-4xl">
                What&apos;s on the board
              </h2>
              <p className="mt-2 max-w-2xl text-[var(--hq-fog)]">
                Priorities and open loops for today.
              </p>
              <Separator className="my-8 bg-[var(--hq-line)]" />
              {!snapshot.nowBody ? (
                <EmptyState message="No Now state yet — add priorities when you capture notes." />
              ) : (
                <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
                  <div>
                    {snapshot.nowPriorities.length > 0 ? (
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
                    ) : (
                      <EmptyState message="No priorities listed." />
                    )}
                  </div>
                  <div className="border-l border-[var(--hq-line)] pl-6">
                    <h3 className="font-[family-name:var(--font-hq-display)] text-xl">
                      Open loops
                    </h3>
                    {snapshot.nowOpenLoops.length === 0 ? (
                      <EmptyState message="No open loops listed." />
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
            </section>

            <section id="browse-research" className="scroll-mt-20">
              <p className="text-xs uppercase tracking-[0.22em] text-[var(--hq-brass)]">
                Research
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-hq-display)] text-3xl sm:text-4xl">
                Open threads
              </h2>
              <p className="mt-2 max-w-2xl text-[var(--hq-fog)]">
                Build list and parked research — leaves under the Research hub.
              </p>
              <Separator className="my-8 bg-[var(--hq-line)]" />

              {openResearch.length === 0 && snapshot.researchDocs.length === 0 ? (
                <EmptyState message="No open research TODOs found." />
              ) : (
                <div className="grid gap-12 lg:grid-cols-2">
                  <div>
                    <h3 className="font-[family-name:var(--font-hq-display)] text-xl">
                      Build list
                    </h3>
                    <ul className="mt-5 space-y-3">
                      {openResearch.map((todo) => (
                        <li
                          key={todo.text}
                          className="border-b border-[var(--hq-line)] pb-3 text-[15px] leading-relaxed text-[var(--hq-cream)]"
                        >
                          {todo.text}
                        </li>
                      ))}
                    </ul>
                    {openCapture.length > 0 && (
                      <>
                        <h3 className="mt-10 font-[family-name:var(--font-hq-display)] text-xl">
                          Capture / ops
                        </h3>
                        <ul className="mt-5 space-y-3">
                          {openCapture.map((todo) => (
                            <li
                              key={todo.text}
                              className="border-b border-[var(--hq-line)] pb-3 text-[15px] text-[var(--hq-fog)]"
                            >
                              {todo.text}
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                  <div className="space-y-8">
                    {snapshot.researchDocs.map((doc) => (
                      <article key={doc.slug} className="max-w-prose">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-[family-name:var(--font-hq-display)] text-xl">
                            {doc.title}
                          </h3>
                          <Badge
                            variant="outline"
                            className="border-[var(--hq-line)] text-[var(--hq-muted)]"
                          >
                            stub
                          </Badge>
                        </div>
                        <p className="mt-2 text-sm text-[var(--hq-brass)]">{doc.statusLine}</p>
                        <p className="mt-3 text-[15px] leading-relaxed text-[var(--hq-fog)]">
                          {stripMarkdownLight(doc.summary)}
                        </p>
                      </article>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <section id="browse-vault" className="scroll-mt-20">
              <p className="text-xs uppercase tracking-[0.22em] text-[var(--hq-brass)]">
                Pending vault
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-hq-display)] text-3xl sm:text-4xl">
                Waiting to flush to the PC vault
              </h2>
              <p className="mt-2 max-w-2xl text-[var(--hq-fog)]">
                Shop / Startup / Creative captures parked until rawi-pc is up.
              </p>
              <Separator className="my-8 bg-[var(--hq-line)]" />

              {snapshot.vaultItems.length === 0 ? (
                <EmptyState message="Pending vault is empty." />
              ) : (
                <ul className="divide-y divide-[var(--hq-line)]">
                  {snapshot.vaultItems.map((item) => (
                    <li
                      key={item.id}
                      className="grid gap-3 py-6 sm:grid-cols-[7rem_1fr] sm:gap-8"
                    >
                      <div className="text-xs uppercase tracking-[0.18em] text-[var(--hq-muted)]">
                        <div>{item.source}</div>
                        <div className="mt-2 text-[var(--hq-brass)]">{item.status}</div>
                      </div>
                      <div>
                        <h3 className="font-[family-name:var(--font-hq-display)] text-xl text-[var(--hq-cream)]">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-sm text-[var(--hq-muted)]">{item.target}</p>
                        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[var(--hq-fog)]">
                          {stripMarkdownLight(item.excerpt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section id="browse-creative" className="scroll-mt-20">
              <p className="text-xs uppercase tracking-[0.22em] text-[var(--hq-brass)]">
                Creative
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-hq-display)] text-3xl sm:text-4xl">
                {snapshot.creativeThread?.title ?? "Parked creative work"}
              </h2>
              <p className="mt-2 max-w-2xl text-[var(--hq-fog)]">
                Wired to the Creative hub — lyrics, games, music interconnect later.
              </p>
              <Separator className="my-8 bg-[var(--hq-line)]" />
              {!snapshot.creativeThread ? (
                <EmptyState message="No creative thread parked yet." />
              ) : (
                <div className="max-w-3xl">
                  <p className="text-[15px] leading-relaxed text-[var(--hq-fog)]">
                    {stripMarkdownLight(snapshot.creativeThread.summary)}
                  </p>
                  <pre className="mt-8 whitespace-pre-wrap border-l border-[var(--hq-brass)]/50 pl-5 font-[family-name:var(--font-hq-sans)] text-[15px] leading-relaxed text-[var(--hq-cream)]">
                    {stripMarkdownLight(
                      snapshot.creativeThread.body
                        .replace(/^#\s+.+\n+/, "")
                        .slice(0, 1200),
                    )}
                    {snapshot.creativeThread.body.length > 1200 ? "…" : ""}
                  </pre>
                </div>
              )}
            </section>
          </div>

          <AgentPanel />

          {snapshot.doneTodos.length > 0 && (
            <section className="scroll-mt-20 opacity-80">
              <p className="text-xs uppercase tracking-[0.22em] text-[var(--hq-muted)]">Done</p>
              <ul className="mt-4 space-y-2 text-sm text-[var(--hq-muted)]">
                {snapshot.doneTodos.map((todo) => (
                  <li key={todo.text} className="line-through decoration-[var(--hq-line)]">
                    {todo.text}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>

      <footer className="relative z-10 border-t border-[var(--hq-line)] px-5 py-8 text-sm text-[var(--hq-muted)] sm:px-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span>3ab8oor · personal notes — search · browse · map · agent</span>
          <span className="font-mono text-xs">notes: {snapshot.sourceRoot}</span>
        </div>
      </footer>
    </div>
  );
}
