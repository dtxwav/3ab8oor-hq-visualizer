import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import matter from "gray-matter";
import type {
  HqSnapshot,
  HqSourceFile,
  ResearchDoc,
  ResearchTodo,
  VaultItem,
} from "@/lib/hq-types";
import { buildMindMapGraph } from "@/lib/mindmap-graph";

const CONTENT_HQ = join(process.cwd(), "content", "hq");

const LIVE_STORE_CANDIDATES = [
  process.env.HQ_STORE_PATH,
  "/cursor/stores/self",
].filter(Boolean) as string[];

type PathMap = {
  notes: string;
  stateNow: string;
  queue: string;
  itemsDir: string;
  knowledge: string;
  durability: string;
  telegram: string;
};

function livePaths(): PathMap {
  return {
    notes: "notes.md",
    stateNow: "docs/state-now.md",
    queue: "internal/pending-vault/QUEUE.md",
    itemsDir: "internal/pending-vault/items",
    knowledge: "docs/knowledge-graph-research.md",
    durability: "docs/durability-and-recovery.md",
    telegram: "docs/telegram-adaptive-poll.md",
  };
}

function snapshotPaths(): PathMap {
  return {
    notes: "notes.md",
    stateNow: "state-now.md",
    queue: "pending-vault/QUEUE.md",
    itemsDir: "pending-vault/items",
    knowledge: "knowledge-graph-research.md",
    durability: "durability-and-recovery.md",
    telegram: "telegram-adaptive-poll.md",
  };
}

function resolveRoots(): { root: string; live: boolean; paths: PathMap } {
  for (const candidate of LIVE_STORE_CANDIDATES) {
    const notesPath = join(/* turbopackIgnore: true */ candidate, "notes.md");
    if (existsSync(/* turbopackIgnore: true */ notesPath)) {
      return { root: candidate, live: true, paths: livePaths() };
    }
  }
  return { root: CONTENT_HQ, live: false, paths: snapshotPaths() };
}

function readText(
  root: string,
  rel: string,
): { ok: true; text: string } | { ok: false; error: string } {
  const full = join(/* turbopackIgnore: true */ root, rel);
  if (!existsSync(/* turbopackIgnore: true */ full)) {
    return { ok: false, error: `Missing file: ${rel}` };
  }
  try {
    return {
      ok: true,
      text: readFileSync(/* turbopackIgnore: true */ full, "utf8"),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: message };
  }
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
  return para?.replace(/\n/g, " ").slice(0, 280) ?? "";
}

function statusLine(markdown: string): string {
  const match = markdown.match(/\*\*Status:\*\*\s*(.+)/);
  return match?.[1]?.trim() ?? "Captured";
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

function loadVaultItems(
  root: string,
  itemsDirRel: string,
  queueText: string | null,
): VaultItem[] {
  if (!queueText) return [];
  const rows = parseQueue(queueText);
  return rows.map((row) => {
    const itemPath = join(
      /* turbopackIgnore: true */ root,
      itemsDirRel,
      row.file.replace(/^items\//, ""),
    );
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

function buildResearchDocs(
  docs: { slug: string; title: string; text: string | null }[],
): ResearchDoc[] {
  return docs
    .filter((d): d is { slug: string; title: string; text: string } =>
      Boolean(d.text),
    )
    .map((d) => ({
      slug: d.slug,
      title: d.title,
      statusLine: statusLine(d.text),
      summary: firstParagraph(d.text),
    }));
}

export function loadHqSnapshot(): HqSnapshot {
  const { root, live, paths } = resolveRoots();
  const errors: string[] = [];
  const sources: HqSourceFile[] = [];

  const read = (key: string, label: string, rel: string) => {
    const result = readText(root, rel);
    if (!result.ok) {
      sources.push({
        key,
        label,
        path: rel,
        status: "missing",
        error: result.error,
      });
      errors.push(result.error);
      return null;
    }
    if (!result.text.trim()) {
      sources.push({ key, label, path: rel, status: "empty" });
      return "";
    }
    sources.push({ key, label, path: rel, status: "ok" });
    return result.text;
  };

  const notesText = read("notes", "notes.md", paths.notes);
  const stateText = read("state-now", "state-now.md", paths.stateNow);
  const queueText = read("queue", "pending vault QUEUE", paths.queue);
  const knowledgeText = read(
    "knowledge-graph",
    "knowledge-graph-research.md",
    paths.knowledge,
  );
  const durabilityText = read(
    "durability",
    "durability-and-recovery.md",
    paths.durability,
  );
  const telegramText = read(
    "telegram-poll",
    "telegram-adaptive-poll.md",
    paths.telegram,
  );

  let nowBody = "";
  let nowPriorities: string[] = [];
  let nowOpenLoops: string[] = [];
  if (stateText) {
    const parsed = matter(stateText);
    nowBody = parsed.content.trim();
    nowPriorities = parseNumberedOrBullets(
      extractSection(nowBody, "Priorities"),
    );
    nowOpenLoops = parseNumberedOrBullets(
      extractSection(nowBody, "Open loops"),
    );
  }

  let researchTodos: ResearchTodo[] = [];
  let captureTodos: ResearchTodo[] = [];
  let doneTodos: ResearchTodo[] = [];
  if (notesText) {
    researchTodos = parseChecklist(
      extractSection(notesText, "Research / build (when PC + bot up)"),
    );
    captureTodos = parseChecklist(extractSection(notesText, "Capture / ops"));
    doneTodos = parseChecklist(extractSection(notesText, "Done"));
  }

  const vaultItems = loadVaultItems(root, paths.itemsDir, queueText);

  const itemsAbs = join(/* turbopackIgnore: true */ root, paths.itemsDir);
  if (existsSync(/* turbopackIgnore: true */ itemsAbs)) {
    const count = readdirSync(/* turbopackIgnore: true */ itemsAbs).filter(
      (f) => f.endsWith(".md"),
    ).length;
    sources.push({
      key: "vault-items",
      label: `pending vault items (${count})`,
      path: paths.itemsDir,
      status: count > 0 ? "ok" : "empty",
    });
  } else {
    sources.push({
      key: "vault-items",
      label: "pending vault items",
      path: paths.itemsDir,
      status: "missing",
      error: `Missing directory: ${paths.itemsDir}`,
    });
  }

  const researchDocs = buildResearchDocs([
    {
      slug: "knowledge-graph",
      title: "Knowledge graph / intersecting notes",
      text: knowledgeText,
    },
    {
      slug: "durability",
      title: "Durability & recovery",
      text: durabilityText,
    },
    {
      slug: "telegram-poll",
      title: "Adaptive Telegram poll",
      text: telegramText,
    },
  ]);

  const creativeItem =
    vaultItems.find(
      (item) =>
        item.target.toLowerCase().includes("creative") ||
        item.title.toLowerCase().includes("skit") ||
        item.title.toLowerCase().includes("instagram"),
    ) ?? null;

  const creativeThread = creativeItem
    ? {
        title: creativeItem.title,
        summary: creativeItem.excerpt,
        body: (() => {
          const rel = join(
            /* turbopackIgnore: true */ paths.itemsDir,
            creativeItem.file.replace(/^items\//, ""),
          );
          const result = readText(root, rel);
          if (!result.ok) return creativeItem.excerpt;
          return matter(result.text).content.trim();
        })(),
      }
    : null;

  const graph = buildMindMapGraph({
    vaultItems,
    researchDocs,
    researchTodos,
    captureTodos,
    nowPriorities,
    creativeTitle: creativeThread?.title ?? null,
  });

  return {
    loadedAt: new Date().toISOString(),
    sourceRoot: root,
    usingLiveStore: live,
    sources,
    nowBody,
    nowPriorities,
    nowOpenLoops,
    researchTodos,
    captureTodos,
    doneTodos,
    vaultItems,
    researchDocs,
    notesMarkdown: notesText ?? "",
    stateMarkdown: stateText ? matter(stateText).content.trim() : "",
    creativeThread,
    graph,
    errors,
  };
}

export { stripMarkdownLight } from "@/lib/utils";
