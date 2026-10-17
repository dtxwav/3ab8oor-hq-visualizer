"use client";

/**
 * Thin placeholder — Agent is not the product this cut.
 * Keep the tab/panel so the surface isn't gone; no chat polish.
 */
export function AgentPanel() {
  return (
    <section id="agent" className="scroll-mt-20 opacity-90">
      <p className="text-xs uppercase tracking-[0.22em] text-[var(--hq-brass)]">
        Agent
      </p>
      <h2 className="mt-2 font-[family-name:var(--font-hq-display)] text-2xl sm:text-3xl">
        Talk to HQ
      </h2>
      <p className="mt-2 max-w-xl text-sm text-[var(--hq-fog)]">
        Ask about your notes from here later. For now use Cursor HQ chat —
        this panel is just a slot.
      </p>
    </section>
  );
}
