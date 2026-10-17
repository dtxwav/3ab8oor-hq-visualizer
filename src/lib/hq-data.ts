import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import matter from "gray-matter";
import type {
  BrowseArea,
  HqSnapshot,
  HqSourceFile,
  LifeArea,
  ResearchDoc,
  ResearchTodo,
  VaultItem,
  VaultNote,
} from "@/lib/hq-types";
import { buildMindMapGraph } from "@/lib/mindmap-graph";
import {
  buildPriorityQueue,
  emptyCalendarConfig,
  normalizeCalendarConfig,
} from "@/lib/calendar";
import { CALENDAR_TIMEZONE } from "@/lib/work-schedule";
import {
  AREA_META,
  areasForNote,
  extractNoteLinks,
  extractTags,
  primaryAreaFromPath,
} from "@/lib/vault-areas";

const CONTENT_HQ = join(process.cwd(), "content", "hq");
const SNAPSHOT_VAULT = join(CONTENT_HQ, "vault");

const LIVE_VAULT_CANDIDATES = [
  process.env.VAULT_PATH,
  process.env.HQ_VAULT_PATH,
  process.platform === "win32"
    ? join(process.env.USERPROFILE || "C:\\Users\\Andree Cote", "basic-memory")
    : null,
  join(process.cwd(), ".vault"),
  "/cursor/stores/self/internal/vault-mirror",
].filter(Boolean) as string[];

function looksLikeVault(root: string): boolean {
  return (
    existsSync(/* turbopackIgnore: true */ join(root, "State")) ||
    existsSync(/* turbopackIgnore: true */ join(root, "Projects")) ||
    existsSync(/* turbopackIgnore: true */ join(root, "Creative")) ||
    existsSync(/* turbopackIgnore: true */ join(root, "Daily"))
  );
}

function walkMarkdown(dir: string, base: string, out: string[] = []): string[] {
  if (!existsSync(/* turbopackIgnore: true */ dir)) return out;
  let entries: string[];
  try {
    entries = readdirSync(/* turbopackIgnore: true */ dir);
  } catch {
    return out;
  }
  for (const name of entries) {
    // hq-chat is a pipe log (JSON + md), not notes OS content
    if (name.startsWith(".") || name === "node_modules" || name === "hq-chat") {
      continue;
    }
    const full = join(/* turbopackIgnore: true */ dir, name);
    let st;
    try {
      st = statSync(/* turbopackIgnore: true */ full);
    } catch {
      continue;
    }
    if (st.isDirectory()) walkMarkdown(full, base, out);
    else if (name.endsWith(".md")) {
      out.push(relative(base, full).split(sep).join("/"));
    }
  }
  return out;
}

function firstHeading(markdown: string): string {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match?.[1]?.trim() ?? "Untitled";
}

function firstParagraph(markdown: string): string {
  const withoutFm = markdown.replace(/^---[\s\S]*?---\s*/, "");
  const withoutTitle = withoutFm.replace(/^#\s+.+\n+/, "");
  const para = withoutTitle
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find(
      (p) =>
        p &&
        !p.startsWith("#") &&
        !p.startsWith("|") &&
        !p.startsWith("**Status"),
    );
  if (para) return para.replace(/\n/g, " ").slice(0, 280);
  // Fallback: first useful line (lists, bold labels, etc.)
  const line = withoutTitle
    .split("\n")
    .map((l) => l.trim())
    .find(
      (l) =>
        l &&
        !l.startsWith("#") &&
        !l.startsWith("|") &&
        !l.startsWith("---") &&
        !l.startsWith("```"),
    );
  return line?.replace(/^[-*]\s+/, "").slice(0, 280) ?? "";
}

function extractSection(markdown: string, heading: string): string {
  const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(
    `^## ${escaped}\\s*\\n([\\s\\S]*?)(?=^## |\\Z)`,
    "m",
  );
  const match = markdown.match(re);
  return match?.[1]?.trim() ?? "";
}

function parseNumberedOrBullets(section: string): string[] {
  return section
    .split("\n")
    .map((line) => {
      const m = line.match(/^(?:\d+\.|-)\s+(.+)$/);
      return m?.[1]?.trim();
    })
    .filter((line): line is string => Boolean(line));
}

function parseChecklist(sectionBody: string): ResearchTodo[] {
  const lines = sectionBody.split("\n");
  const todos: ResearchTodo[] = [];
  for (const line of lines) {
    const match = line.match(/^- \[( |x|X)\] (.+)$/);
    if (!match) continue;
    const done = match[1].toLowerCase() === "x";
    const raw = match[2].trim();
    const link = raw.match(/\[([^\]]+)\]\(([^)]+)\)/);
    todos.push({
      text: raw.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"),
      done,
      href: link?.[2],
    });
  }
  return todos;
}

function parseQueue(text: string): Omit<VaultItem, "title" | "excerpt">[] {
  const rows: Omit<VaultItem, "title" | "excerpt">[] = [];
  for (const line of text.split("\n")) {
    if (!line.startsWith("|")) continue;
    if (line.includes("| ---") || line.includes("| id ")) continue;
    const cells = line
      .split("|")
      .map((c) => c.trim())
      .filter(Boolean);
    if (cells.length < 6) continue;
    const [id, created, target, source, status, file] = cells;
    if (!id || id === "id") continue;
    rows.push({ id, created, target, source, status, file });
  }
  return rows;
}

function statusLine(markdown: string): string {
  const match = markdown.match(/\*\*Status:\*\*\s*(.+)/);
  return match?.[1]?.trim() ?? "Captured";
}

/** Resolve live vault / mirror / seed root for reads and HQ chat writes. */
export function resolveVaultRoot(): {
  root: string;
  live: boolean;
  mode: "vault" | "mirror" | "seed";
} {
  for (const candidate of LIVE_VAULT_CANDIDATES) {
    if (!looksLikeVault(candidate)) continue;
    const mirror = candidate.includes("vault-mirror");
    return {
      root: candidate,
      live: !mirror,
      mode: mirror ? "mirror" : "vault",
    };
  }
  if (
    looksLikeVault(SNAPSHOT_VAULT) ||
    walkMarkdown(SNAPSHOT_VAULT, SNAPSHOT_VAULT).length > 0
  ) {
    return { root: SNAPSHOT_VAULT, live: false, mode: "seed" };
  }
  return { root: SNAPSHOT_VAULT, live: false, mode: "seed" };
}

function loadVaultNotes(root: string, source: VaultNote["source"]): VaultNote[] {
  const rels = walkMarkdown(root, root);
  const notes: VaultNote[] = [];
  for (const rel of rels) {
    const full = join(/* turbopackIgnore: true */ root, rel);
    let raw: string;
    try {
      raw = readFileSync(/* turbopackIgnore: true */ full, "utf8");
    } catch {
      continue;
    }
    const parsed = matter(raw);
    const body = parsed.content.trim();
    const title =
      (typeof parsed.data.title === "string" && parsed.data.title) ||
      firstHeading(body) ||
      rel;
    const fmSummary =
      (typeof parsed.data.summary === "string" && parsed.data.summary.trim()) ||
      (typeof parsed.data.description === "string" &&
        parsed.data.description.trim()) ||
      "";
    const tags = extractTags(raw);
    const links = extractNoteLinks(body);
    const areas = areasForNote({ path: rel, title, body, tags });
    notes.push({
      id: rel,
      path: rel,
      title,
      body,
      excerpt: fmSummary || firstParagraph(body),
      primaryArea: primaryAreaFromPath(rel),
      areas,
      tags,
      links,
      source,
    });
  }
  return notes;
}

function buildBrowseAreas(notes: VaultNote[]): BrowseArea[] {
  const order: LifeArea[] = [
    "now",
    "shop",
    "creative",
    "startup",
    "projects",
    "life",
    "memory",
    "skills",
    "inbox",
    "research",
    "pending",
  ];
  return order
    .map((id) => {
      const meta = AREA_META[id];
      const areaNotes = notes.filter((n) => n.areas.includes(id));
      return {
        id,
        label: meta.label,
        description: meta.description,
        notes: areaNotes,
      };
    })
    .filter((a) => a.notes.length > 0);
}

function loadCalendarConfig(vaultRoot: string): ReturnType<typeof normalizeCalendarConfig> {
  const candidates = [
    join(/* turbopackIgnore: true */ vaultRoot, "calendar-events.json"),
    join(/* turbopackIgnore: true */ CONTENT_HQ, "calendar-events.json"),
  ];
  for (const path of candidates) {
    if (!existsSync(/* turbopackIgnore: true */ path)) continue;
    try {
      const raw = JSON.parse(readFileSync(/* turbopackIgnore: true */ path, "utf8"));
      return normalizeCalendarConfig(raw);
    } catch {
      // try next
    }
  }
  return emptyCalendarConfig(CALENDAR_TIMEZONE);
}

function loadPendingItems(contentRoot: string): VaultItem[] {
  const queuePath = join(/* turbopackIgnore: true */ contentRoot, "pending-vault", "QUEUE.md");
  const itemsDir = join(/* turbopackIgnore: true */ contentRoot, "pending-vault", "items");
  const flushedDir = join(/* turbopackIgnore: true */ contentRoot, "pending-vault", "flushed");
  if (!existsSync(/* turbopackIgnore: true */ queuePath)) return [];
  let queueText: string;
  try {
    queueText = readFileSync(/* turbopackIgnore: true */ queuePath, "utf8");
  } catch {
    return [];
  }
  return parseQueue(queueText).map((row) => {
    const fileName = row.file.replace(/^(items|flushed)\//, "");
    const itemPath = existsSync(
      /* turbopackIgnore: true */ join(flushedDir, fileName),
    )
      ? join(/* turbopackIgnore: true */ flushedDir, fileName)
      : join(/* turbopackIgnore: true */ itemsDir, fileName);
    let title = row.id;
    let excerpt = row.target;
    if (existsSync(/* turbopackIgnore: true */ itemPath)) {
      try {
        const raw = readFileSync(/* turbopackIgnore: true */ itemPath, "utf8");
        const parsed = matter(raw);
        title = firstHeading(parsed.content) || row.id;
        excerpt = firstParagraph(parsed.content) || row.target;
      } catch {
        // keep defaults
      }
    }
    return { ...row, title, excerpt };
  });
}

export function loadHqSnapshot(): HqSnapshot {
  const { root, live, mode } = resolveVaultRoot();
  const errors: string[] = [];
  const sources: HqSourceFile[] = [];

  const notes = loadVaultNotes(root, live ? "vault" : "seed");
  sources.push({
    key: "vault",
    label: `vault notes (${notes.length})`,
    path: root,
    status: notes.length > 0 ? "ok" : "empty",
  });

  if (notes.length === 0) {
    errors.push("No vault markdown found at the resolved notes root.");
  }

  const stateNote =
    notes.find((n) => n.path.toLowerCase() === "state/now.md") ?? null;
  const stateMarkdown = stateNote?.body ?? "";
  const nowPriorities = stateNote
    ? parseNumberedOrBullets(extractSection(stateMarkdown, "Priorities"))
    : [];
  const nowOpenLoops = stateNote
    ? parseNumberedOrBullets(extractSection(stateMarkdown, "Open loops"))
    : [];

  // HQ notes.md checklist (optional overlay)
  let researchTodos: ResearchTodo[] = [];
  let captureTodos: ResearchTodo[] = [];
  let doneTodos: ResearchTodo[] = [];
  let notesMarkdown = "";
  const notesOverlay = join(/* turbopackIgnore: true */ CONTENT_HQ, "notes.md");
  if (existsSync(/* turbopackIgnore: true */ notesOverlay)) {
    try {
      notesMarkdown = readFileSync(/* turbopackIgnore: true */ notesOverlay, "utf8");
      researchTodos = parseChecklist(
        extractSection(notesMarkdown, "Research / build (when PC + bot up)"),
      );
      captureTodos = parseChecklist(extractSection(notesMarkdown, "Capture / ops"));
      doneTodos = parseChecklist(extractSection(notesMarkdown, "Done"));
      sources.push({
        key: "notes-overlay",
        label: "notes.md (HQ board)",
        path: "notes.md",
        status: "ok",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(message);
    }
  }

  const vaultItems = loadPendingItems(CONTENT_HQ);
  sources.push({
    key: "pending",
    label: `pending vault (${vaultItems.length})`,
    path: "pending-vault",
    status: vaultItems.length > 0 ? "ok" : "empty",
  });

  // Research docs from vault Research/ folder
  const researchDocs: ResearchDoc[] = notes
    .filter((n) => n.primaryArea === "research")
    .map((n) => ({
      slug: n.id.replace(/\.md$/i, "").replace(/\//g, "-"),
      title: n.title,
      statusLine: statusLine(n.body),
      summary: n.excerpt,
    }));

  const creativeNote =
    notes.find((n) => n.primaryArea === "creative") ??
    notes.find((n) => n.areas.includes("creative")) ??
    null;

  const creativeThread = creativeNote
    ? {
        title: creativeNote.title,
        summary: creativeNote.excerpt,
        body: creativeNote.body,
      }
    : null;

  const areas = buildBrowseAreas(notes);

  const calendar = loadCalendarConfig(root);
  sources.push({
    key: "calendar",
    label: `calendar events (${calendar.events.length + calendar.dayChips.length})`,
    path: "calendar-events.json",
    status:
      calendar.events.length + calendar.dayChips.length > 0 ? "ok" : "empty",
  });

  const priorityQueue = buildPriorityQueue({
    nowPriorities,
    notes,
  });

  const graph = buildMindMapGraph({
    notes,
    vaultItems,
    researchDocs,
    researchTodos,
    captureTodos,
    nowPriorities,
  });

  return {
    loadedAt: new Date().toISOString(),
    sourceRoot: root,
    usingLiveVault: live,
    dataMode: mode,
    sources,
    notes,
    areas,
    nowBody: stateMarkdown,
    nowPriorities,
    nowOpenLoops,
    researchTodos,
    captureTodos,
    doneTodos,
    vaultItems,
    researchDocs,
    notesMarkdown,
    stateMarkdown,
    creativeThread,
    calendar,
    priorityQueue,
    graph,
    errors,
  };
}

export { stripMarkdownLight } from "@/lib/utils";
