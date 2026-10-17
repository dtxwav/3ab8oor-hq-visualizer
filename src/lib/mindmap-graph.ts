import type {
  GraphEdge,
  GraphNode,
  HqSnapshot,
  MindKind,
  ResearchDoc,
  ResearchTodo,
  VaultItem,
} from "@/lib/hq-types";

function short(text: string, max = 42): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

function classifyVault(item: VaultItem): MindKind {
  const blob = `${item.target} ${item.title}`.toLowerCase();
  if (blob.includes("creative") || blob.includes("skit") || blob.includes("instagram")) {
    return "creative";
  }
  if (blob.includes("someday") || blob.includes("startup") || blob.includes("note")) {
    return "startup";
  }
  if (blob.includes("shop") || blob.includes("boss")) {
    return "shop";
  }
  return "vault";
}

function hubForVault(kind: MindKind): string {
  switch (kind) {
    case "creative":
      return "hub-creative";
    case "startup":
      return "hub-startup";
    case "shop":
      return "hub-shop";
    default:
      return "hub-vault";
  }
}

/**
 * Build a mind-map graph: HQ center → Now hubs (Shop, Creative, Startup,
 * Research, Telegram deferred) with wires to pending vault + research stubs.
 */
export function buildMindMapGraph(input: {
  vaultItems: VaultItem[];
  researchDocs: ResearchDoc[];
  researchTodos: ResearchTodo[];
  captureTodos: ResearchTodo[];
  nowPriorities: string[];
  creativeTitle: string | null;
}): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const nodes: GraphNode[] = [
    {
      id: "hq",
      label: "3ab8oor",
      kind: "hq",
      detail: "Personal-assistant HQ",
    },
    {
      id: "hub-now",
      label: "Now",
      kind: "now",
      detail: "Priorities on the board",
      href: "#now",
    },
    {
      id: "hub-shop",
      label: "Shop",
      kind: "shop",
      detail: "Boss reminders + personal shop",
      href: "#vault",
    },
    {
      id: "hub-creative",
      label: "Creative",
      kind: "creative",
      detail: "Skits / music / games",
      href: "#creative",
    },
    {
      id: "hub-startup",
      label: "Startup",
      kind: "startup",
      detail: "Someday ideas backlog",
      href: "#vault",
    },
    {
      id: "hub-research",
      label: "Research",
      kind: "research",
      detail: "Deferred until PC + bot",
      href: "#research",
    },
    {
      id: "hub-telegram",
      label: "Telegram",
      kind: "telegram",
      detail: "Inbound deferred · poll stub",
      href: "#research",
    },
    {
      id: "hub-vault",
      label: "Pending vault",
      kind: "vault",
      detail: "Flush when rawi-pc is up",
      href: "#vault",
    },
  ];

  const edges: GraphEdge[] = [
    { from: "hq", to: "hub-now" },
    { from: "hq", to: "hub-shop" },
    { from: "hq", to: "hub-creative" },
    { from: "hq", to: "hub-startup" },
    { from: "hq", to: "hub-research" },
    { from: "hq", to: "hub-telegram" },
    { from: "hub-now", to: "hub-shop", label: "priority" },
    { from: "hub-now", to: "hub-creative", label: "priority" },
    { from: "hub-now", to: "hub-startup", label: "priority" },
    { from: "hub-now", to: "hub-vault", label: "open loop" },
    { from: "hub-vault", to: "hub-shop" },
    { from: "hub-vault", to: "hub-creative" },
    { from: "hub-vault", to: "hub-startup" },
    { from: "hub-research", to: "hub-telegram", label: "related" },
  ];

  // Priority leaves under Now (short labels)
  input.nowPriorities.slice(0, 4).forEach((p, i) => {
    const id = `now-p-${i}`;
    nodes.push({
      id,
      label: short(p.replace(/\*\*/g, ""), 48),
      kind: "now",
      detail: p,
      href: "#now",
    });
    edges.push({ from: "hub-now", to: id });
    const lower = p.toLowerCase();
    if (lower.includes("shop")) edges.push({ from: "hub-shop", to: id });
    if (lower.includes("creative") || lower.includes("skit")) {
      edges.push({ from: "hub-creative", to: id });
    }
    if (lower.includes("startup") || lower.includes("someday")) {
      edges.push({ from: "hub-startup", to: id });
    }
  });

  for (const item of input.vaultItems) {
    const kind = classifyVault(item);
    const id = `vault-${item.id}`;
    nodes.push({
      id,
      label: short(item.title, 40),
      kind,
      detail: item.excerpt,
      href: "#vault",
    });
    edges.push({ from: "hub-vault", to: id });
    edges.push({ from: hubForVault(kind), to: id });
  }

  // Explicit Creative ↔ IRL skits wire
  const creativeItem = input.vaultItems.find((v) => classifyVault(v) === "creative");
  if (creativeItem) {
    edges.push({
      from: "hub-creative",
      to: `vault-${creativeItem.id}`,
      label: "IRL skits",
    });
  } else if (input.creativeTitle) {
    nodes.push({
      id: "leaf-creative",
      label: short(input.creativeTitle, 40),
      kind: "creative",
      href: "#creative",
    });
    edges.push({ from: "hub-creative", to: "leaf-creative", label: "IRL skits" });
  }

  for (const doc of input.researchDocs) {
    const id = `research-${doc.slug}`;
    nodes.push({
      id,
      label: short(doc.title, 40),
      kind: "research",
      detail: doc.statusLine,
      href: "#research",
    });
    edges.push({ from: "hub-research", to: id });
    if (doc.slug === "knowledge-graph" || doc.slug === "durability") {
      edges.push({
        from: "hub-research",
        to: id,
        label: doc.slug === "durability" ? "durability" : "knowledge-graph",
      });
    }
    if (doc.slug === "telegram-poll") {
      edges.push({ from: "hub-telegram", to: id, label: "poll stub" });
    }
    if (doc.slug === "durability") {
      edges.push({ from: id, to: "research-knowledge-graph", label: "related" });
    }
  }

  // Cross-wire Research ↔ durability / knowledge-graph explicitly
  const hasKg = input.researchDocs.some((d) => d.slug === "knowledge-graph");
  const hasDur = input.researchDocs.some((d) => d.slug === "durability");
  if (hasKg && hasDur) {
    edges.push({
      from: "research-knowledge-graph",
      to: "research-durability",
      label: "intersect",
    });
  }

  const openResearch = input.researchTodos.filter((t) => !t.done).slice(0, 6);
  openResearch.forEach((todo, i) => {
    const id = `todo-r-${i}`;
    const lower = todo.text.toLowerCase();
    nodes.push({
      id,
      label: short(todo.text, 44),
      kind: "todo",
      detail: todo.text,
      href: "#research",
    });
    edges.push({ from: "hub-research", to: id });
    if (lower.includes("telegram") || lower.includes("poll")) {
      edges.push({ from: "hub-telegram", to: id });
    }
    if (lower.includes("password") || lower.includes("log") || lower.includes("wipe")) {
      edges.push({ from: "research-durability", to: id });
    }
    if (lower.includes("knowledge") || lower.includes("mind") || lower.includes("graph")) {
      edges.push({ from: "research-knowledge-graph", to: id });
    }
  });

  const telegramOps = input.captureTodos.filter(
    (t) => !t.done && t.text.toLowerCase().includes("telegram"),
  );
  for (const [i, todo] of telegramOps.entries()) {
    const id = `todo-tg-${i}`;
    nodes.push({
      id,
      label: short(todo.text, 44),
      kind: "telegram",
      detail: todo.text,
      href: "#research",
    });
    edges.push({ from: "hub-telegram", to: id });
  }

  // Dedupe edges
  const seen = new Set<string>();
  const uniqueEdges = edges.filter((e) => {
    const key = `${e.from}->${e.to}:${e.label ?? ""}`;
    if (seen.has(key)) return false;
    // skip self
    if (e.from === e.to) return false;
    seen.add(key);
    return true;
  });

  // Drop edges pointing at missing nodes
  const ids = new Set(nodes.map((n) => n.id));
  const validEdges = uniqueEdges.filter((e) => ids.has(e.from) && ids.has(e.to));

  return { nodes, edges: validEdges };
}

export function snapshotToMindMap(snapshot: HqSnapshot) {
  return snapshot.graph;
}
