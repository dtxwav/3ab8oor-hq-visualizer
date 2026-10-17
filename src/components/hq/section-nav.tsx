"use client";

import { cn } from "@/lib/utils";

export type NotesTab = "map" | "browse" | "search" | "agent";

const TABS: { id: NotesTab; label: string }[] = [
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
              "px-3 py-1.5 text-sm tracking-wide transition-colors",
              isActive
                ? "border-b-2 border-[var(--hq-brass)] text-[var(--hq-cream)]"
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
