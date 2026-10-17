"use client";

import { cn } from "@/lib/utils";

const LINKS = [
  { href: "#search", label: "Search" },
  { href: "#browse", label: "Browse" },
  { href: "#map", label: "Map" },
  { href: "#agent", label: "Agent" },
] as const;

export function SectionNav({ className }: { className?: string }) {
  return (
    <nav
      aria-label="Main"
      className={cn(
        "flex flex-wrap items-center gap-x-5 gap-y-2 text-sm tracking-wide text-[var(--hq-muted)]",
        className,
      )}
    >
      {LINKS.map((link) => (
        <a
          key={link.href}
          href={link.href}
          className="hq-nav-link border-b border-transparent pb-0.5 transition-colors hover:border-[var(--hq-brass)] hover:text-[var(--hq-cream)]"
        >
          {link.label}
        </a>
      ))}
    </nav>
  );
}
