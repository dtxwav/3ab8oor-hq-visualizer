"use client";

import { cn } from "@/lib/utils";

export type NotesTab =
  | "summary"
  | "calendar"
  | "map"
  | "browse"
  | "search"
  | "agent";

const TABS: { id: NotesTab; label: string }[] = [
  { id: "summary", label: "Summary" },
  { id: "calendar", label: "Calendar" },
  { id: "map", label: "Map" },
  { id: "browse", label: "Browse" },
  { id: "search", label: "Search" },
  { id: "agent", label: "Agent" },
];

type Props = {
  active: NotesTab;
  onChange: (tab: NotesTab) => void;
  className?: string;
};

export function SectionNav({ active, onChange, className }: Props) {
  return (
    <nav
      aria-label="Notes OS"
      className={cn("flex items-center gap-1", className)}
    >
      {TABS.map((tab) => {
        const isActive = active === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "px-2 py-1.5 text-xs tracking-wide transition-colors sm:px-3 sm:text-sm",
              isActive
                ? "border-b-2 border-[var(--brand-yellow)] text-[var(--hq-cream)]"
                : "border-b-2 border-transparent text-[var(--hq-muted)] hover:text-[var(--hq-cream)]",
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
