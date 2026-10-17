import type {
  GraphEdge,
  GraphNode,
  HqSnapshot,
  LifeArea,
  MindKind,
  ResearchDoc,
  ResearchTodo,
  VaultItem,
  VaultNote,
} from "@/lib/hq-types";
import { AREA_META } from "@/lib/vault-areas";

function short(text: string, max = 42): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

function hubId(area: LifeArea): string {
  return `hub-${area}`;
}

function kindForArea(area: LifeArea): MindKind {
  return AREA_META[area].kind;
}

function noteNodeId(note: VaultNote): string {
  // React Flow uses CSS selectors for node ids — no dots/slashes.
  return `note-${note.id.replace(/[^\w-]+/g, "_")}`;
}

/**
 * Mind map over real vault notes:
 * HQ → life-area hubs → notes.
 * A note wires to EVERY area it belongs to (intersecting categories).
 * Wikilinks / shared hubs add cross-wires between notes.
 */
export function buildMindMapGraph(input: {
  notes: VaultNote[];
  vaultItems: VaultItem[];
  researchDocs: ResearchDoc[];
  researchTodos: ResearchTodo[];
  captureTodos: ResearchTodo[];
  nowPriorities: string[];
}): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const nodes: GraphNode[] = [
    {
      id: "hq",
      label: "3ab8oor",
      kind: "hq",
      detail: "Personal notes",
    },
  ];
  const edges: GraphEdge[] = [];

  // Which hubs actually have content
  const usedAreas = new Set<LifeArea>();
  for (const note of input.notes) {
    for (const a of note.areas) usedAreas.add(a);
  }
  if (input.nowPriorities.length > 0) usedAreas.add("now");
  if (input.vaultItems.length > 0) usedAreas.add("pending");

  const hubOrder: LifeArea[] = [
    "now",
    "shop",
    "creative",
    "startup",
    "projects",
    "life",
    "memory",
    "research",
    "skills",
    "inbox",
    "pending",
  ];

  for (const area of hubOrder) {
    if (!usedAreas.has(area)) continue;
    const meta = AREA_META[area];
    nodes.push({
      id: hubId(area),
      label: meta.label,
      kind: kindForArea(area),
      detail: meta.description,
      href: `#browse-${area}`,
    });
    edges.push({ from: "hq", to: hubId(area) });
  }

  // Soft Now → work hubs
  for (const area of ["shop", "creative", "startup", "pending"] as LifeArea[]) {
    if (usedAreas.has("now") && usedAreas.has(area)) {
      edges.push({ from: hubId("now"), to: hubId(area), label: "priority" });
    }
  }

  // Priority leaves under Now
  input.nowPriorities.slice(0, 5).forEach((p, i) => {
    if (!usedAreas.has("now")) return;
    const id = `now-p-${i}`;
    nodes.push({
      id,
      label: short(p.replace(/\*\*/g, ""), 48),
      kind: "now",
      detail: p,
      href: "#browse-now",
    });
    edges.push({ from: hubId("now"), to: id });
    const lower = p.toLowerCase();
    if (lower.includes("shop") && usedAreas.has("shop")) {
      edges.push({ from: hubId("shop"), to: id, label: "intersect" });
    }
    if (
      (lower.includes("creative") || lower.includes("skit")) &&
      usedAreas.has("creative")
    ) {
      edges.push({ from: hubId("creative"), to: id, label: "intersect" });
    }
    if (
      (lower.includes("startup") || lower.includes("someday")) &&
      usedAreas.has("startup")
    ) {
      edges.push({ from: hubId("startup"), to: id, label: "intersect" });
    }
  });

  // Cap leaves so the map stays navigable (State/now stays a hub source, not a leaf)
  const leafNotes = input.notes
    .filter((n) => n.path.toLowerCase() !== "state/now.md")
    .slice(0, 40);
  const allNotes = input.notes;

  const noteIdsByPath = new Map<string, string>();
  const noteIdsByTitle = new Map<string, string>();

  function registerAliases(note: VaultNote, id: string) {
    const pathKey = note.path.toLowerCase().replace(/\.md$/, "");
    noteIdsByPath.set(note.path.toLowerCase(), id);
    noteIdsByPath.set(pathKey, id);
    noteIdsByTitle.set(note.title.toLowerCase(), id);
    const base = note.path.split("/").pop()?.replace(/\.md$/i, "") ?? "";
    if (base) {
      noteIdsByTitle.set(base.toLowerCase(), id);
      noteIdsByPath.set(base.toLowerCase(), id);
    }
  }

  function resolveLink(link: string): string | undefined {
    const key = link.replace(/\\/g, "/").toLowerCase().replace(/\.md$/, "");
    return (
      noteIdsByPath.get(key) ||
      noteIdsByPath.get(`${key}.md`) ||
      noteIdsByTitle.get(link.toLowerCase()) ||
      noteIdsByTitle.get(key.split("/").pop() || "")
    );
  }

  for (const note of leafNotes) {
    const id = noteNodeId(note);
    registerAliases(note, id);

    const primary = note.primaryArea;
    nodes.push({
      id,
      label: short(note.title, 40),
      kind: kindForArea(primary),
      detail: note.excerpt,
      href: `#note-${encodeURIComponent(note.id)}`,
    });

    // Wire to EVERY area hub — intersecting categories (multi-parent)
    for (const area of note.areas) {
      if (!usedAreas.has(area)) continue;
      edges.push({
        from: hubId(area),
        to: id,
        label: area === primary ? undefined : "intersect",
      });
    }
  }

  // Wikilinks from every note (incl. State/now) → note-to-note + Now → notes
  for (const note of allNotes) {
    const fromLeaf = note.path.toLowerCase() !== "state/now.md";
    const fromId = fromLeaf ? noteNodeId(note) : usedAreas.has("now") ? hubId("now") : null;
    if (!fromId) continue;
    for (const link of note.links) {
      const toId = resolveLink(link);
      if (!toId || toId === fromId) continue;
      edges.push({
        from: fromId,
        to: toId,
        label: fromLeaf ? "link" : "now",
      });
    }
  }

  // Co-membership: notes that share 2+ life areas get a cross-wire
  for (let i = 0; i < leafNotes.length; i++) {
    for (let j = i + 1; j < leafNotes.length; j++) {
      const a = leafNotes[i];
      const b = leafNotes[j];
      const shared = a.areas.filter((x) => b.areas.includes(x));
      if (shared.length < 2) continue;
      edges.push({
        from: noteNodeId(a),
        to: noteNodeId(b),
        label: "shared",
      });
    }
  }

  // Pending vault items (if not already as notes)
  for (const item of input.vaultItems.slice(0, 8)) {
    const id = `pending-${item.id}`;
    if (nodes.some((n) => n.id === id)) continue;
    nodes.push({
      id,
      label: short(item.title, 40),
      kind: "pending",
      detail: item.excerpt,
      href: "#browse-pending",
    });
    if (usedAreas.has("pending")) {
      edges.push({ from: hubId("pending"), to: id });
    }
    const blob = `${item.target} ${item.title}`.toLowerCase();
    if (blob.includes("shop") && usedAreas.has("shop")) {
      edges.push({ from: hubId("shop"), to: id, label: "intersect" });
    }
    if (
      (blob.includes("creative") || blob.includes("skit")) &&
      usedAreas.has("creative")
    ) {
      edges.push({ from: hubId("creative"), to: id, label: "intersect" });
    }
    if (
      (blob.includes("someday") || blob.includes("startup")) &&
      usedAreas.has("startup")
    ) {
      edges.push({ from: hubId("startup"), to: id, label: "intersect" });
    }
  }

  // Open research TODOs as light leaves
  input.researchTodos
    .filter((t) => !t.done)
    .slice(0, 4)
    .forEach((todo, i) => {
      if (!usedAreas.has("research")) return;
      const id = `todo-r-${i}`;
      nodes.push({
        id,
        label: short(todo.text, 44),
        kind: "todo",
        detail: todo.text,
        href: "#browse-research",
      });
      edges.push({ from: hubId("research"), to: id });
    });

  // Dedupe
  const seen = new Set<string>();
  const uniqueEdges = edges.filter((e) => {
    const key = `${e.from}->${e.to}:${e.label ?? ""}`;
    if (seen.has(key)) return false;
    if (e.from === e.to) return false;
    seen.add(key);
    return true;
  });

  const ids = new Set(nodes.map((n) => n.id));
  const validEdges = uniqueEdges.filter((e) => ids.has(e.from) && ids.has(e.to));

  return { nodes, edges: validEdges };
}

export function snapshotToMindMap(snapshot: HqSnapshot) {
  return snapshot.graph;
}
