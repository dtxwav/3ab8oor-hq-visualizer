import { Badge } from "@/components/ui/badge";
import type { HqSnapshot } from "@/lib/hq-types";

export function DataStatusBar({ snapshot }: { snapshot: HqSnapshot }) {
  const missing = snapshot.sources.filter((s) => s.status === "missing").length;
  const ok = snapshot.sources.filter((s) => s.status === "ok").length;

  const modeLabel =
    snapshot.dataMode === "vault"
      ? "Live vault"
      : snapshot.dataMode === "mirror"
        ? "Vault mirror"
        : "Seeded vault";

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--hq-muted)]">
      <Badge
        variant="outline"
        className="border-[var(--hq-line)] bg-transparent text-[var(--hq-cream)]"
      >
        {modeLabel}
      </Badge>
      <span>
        {snapshot.notes.length} notes · {ok} sources ready
        {missing > 0 ? ` · ${missing} missing` : ""}
      </span>
      <span className="opacity-70">
        loaded {new Date(snapshot.loadedAt).toLocaleString()}
      </span>
    </div>
  );
}
