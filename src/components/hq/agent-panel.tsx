"use client";

/** Thin slot only — Agent is not the product focus this cut. */
export function AgentPanel() {
  return (
    <div className="flex h-full items-center justify-center px-6">
      <div className="max-w-sm text-center">
        <p className="text-xs uppercase tracking-[0.22em] text-[var(--hq-brass)]">
          Agent
        </p>
        <p className="mt-3 text-sm text-[var(--hq-fog)]">
          HQ chat hooks up here later. Use Map, Browse, and Search for notes now.
        </p>
      </div>
    </div>
  );
}
