"use client";

import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function AgentPanel() {
  const [draft, setDraft] = useState("");

  return (
    <section id="agent" className="scroll-mt-20">
      <p className="text-xs uppercase tracking-[0.22em] text-[var(--hq-brass)]">
        Agent
      </p>
      <h2 className="mt-2 font-[family-name:var(--font-hq-display)] text-3xl sm:text-4xl">
        Talk to HQ
      </h2>
      <p className="mt-2 max-w-2xl text-[var(--hq-fog)]">
        Ask about your notes, queue a capture, or steer the assistant from here.
        Live chat lands next — this panel is the slot.
      </p>

      <div className="mt-8 max-w-2xl space-y-4">
        <label className="block">
          <span className="sr-only">Message to HQ</span>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={4}
            placeholder="e.g. Park a shop reminder, or link Creative ↔ IRL skits…"
            className="w-full resize-y border border-[var(--hq-line)] bg-[var(--hq-ink)]/60 px-4 py-3 text-[15px] text-[var(--hq-cream)] placeholder:text-[var(--hq-muted)] focus:border-[var(--hq-brass)] focus:outline-none"
          />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled
            title="Wire-up next — chat stub for now"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "border-[var(--hq-brass)]/50 text-[var(--hq-brass)] opacity-70",
            )}
          >
            Send (soon)
          </button>
          <span className="text-xs text-[var(--hq-muted)]">
            Stub · message stays local until agent wire-up
          </span>
        </div>
        {draft.trim() ? (
          <p className="border-l border-[var(--hq-line)] pl-4 text-sm text-[var(--hq-fog)]">
            Draft ready ({draft.trim().length} chars) — not sent yet.
          </p>
        ) : null}
      </div>
    </section>
  );
}
