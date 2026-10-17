import type { LifeArea, MindKind } from "@/lib/hq-types";

export const AREA_META: Record<
  LifeArea,
  { label: string; description: string; kind: MindKind }
> = {
  now: {
    label: "Now",
    description: "What's on the board today",
    kind: "now",
  },
  shop: {
    label: "Shop",
    description: "Shop job — boss list + personal shop todos",
    kind: "shop",
  },
  creative: {
    label: "Creative",
    description: "Skits, music, games, lyrics — interconnecting",
    kind: "creative",
  },
  startup: {
    label: "Startup / Someday",
    description: "Ideas backlog and someday list",
    kind: "startup",
  },
  projects: {
    label: "Projects",
    description: "Endable outcomes with next actions",
    kind: "projects",
  },
  life: {
    label: "Life / Daily",
    description: "Daily notes and life ops",
    kind: "life",
  },
  memory: {
    label: "Memory",
    description: "Preferences, areas, durable facts",
    kind: "memory",
  },
  skills: {
    label: "Skills",
    description: "Playbooks the assistant follows",
    kind: "skills",
  },
  inbox: {
    label: "Inbox",
    description: "Unclassified captures",
    kind: "inbox",
  },
  research: {
    label: "Research",
    description: "Parked research threads",
    kind: "research",
  },
  pending: {
    label: "Pending vault",
    description: "Waiting to flush to the PC vault",
    kind: "pending",
  },
};

const KEYWORD_AREAS: { re: RegExp; area: LifeArea }[] = [
  {
    re: /\bshop\b|boss reminders?|security.?cam|yamaha guitar|sandpaper|checking gold/i,
    area: "shop",
  },
  {
    re: /\bcreative\b|skit|instagram|lyric|irl reel|vst plugin/i,
    area: "creative",
  },
  {
    re: /\bsomeday\b|\bstartup\b|note.?ai|org-assistant|ideas backlog/i,
    area: "startup",
  },
  {
    re: /\bknowledge.?graph\b|\bdurability\b|telegram.?poll|intersecting categor/i,
    area: "research",
  },
];

/** Primary area from vault-relative path (basic-memory layout). */
export function primaryAreaFromPath(relPath: string): LifeArea {
  const p = relPath.replace(/\\/g, "/").toLowerCase();
  if (p.startsWith("state/")) return "now";
  if (p.startsWith("creative/")) return "creative";
  if (p.startsWith("daily/")) return "life";
  if (p.startsWith("memory/")) return "memory";
  if (p.startsWith("skills/")) return "skills";
  if (p.startsWith("inbox/")) return "inbox";
  if (p.startsWith("research/")) return "research";
  if (p.startsWith("projects/")) {
    if (p.includes("someday") || p.includes("music-seed")) return "startup";
    if (p.includes("shop")) return "shop";
    return "projects";
  }
  if (p.includes("pending")) return "pending";
  return "projects";
}

/** Multi-hub membership: path primary + content keywords + tags. */
export function areasForNote(input: {
  path: string;
  title: string;
  body: string;
  tags: string[];
}): LifeArea[] {
  const set = new Set<LifeArea>();
  set.add(primaryAreaFromPath(input.path));

  const blob = `${input.path}\n${input.title}\n${input.body}`;
  for (const { re, area } of KEYWORD_AREAS) {
    if (re.test(blob)) set.add(area);
  }

  for (const tag of input.tags) {
    const t = tag.toLowerCase();
    if (t.includes("shop")) set.add("shop");
    if (t.includes("creative") || t.includes("skit")) set.add("creative");
    if (t.includes("someday") || t.includes("startup")) set.add("startup");
    if (t.includes("research")) set.add("research");
    if (t.includes("life")) set.add("life");
  }

  // Creative ↔ Projects sometimes share music/VST threads
  if (set.has("creative") && /\bvst\b|plugin|music/i.test(blob)) {
    set.add("startup");
  }

  return Array.from(set);
}

export function extractTags(markdown: string): string[] {
  const tags = new Set<string>();
  const fm = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (fm) {
    const tagLine = fm[1].match(/^tags:\s*\[([^\]]*)\]/m) || fm[1].match(/^tags:\s*(.+)$/m);
    if (tagLine) {
      for (const part of tagLine[1].split(/[, ]+/)) {
        const t = part.replace(/['"]/g, "").trim();
        if (t) tags.add(t);
      }
    }
  }
  for (const m of markdown.matchAll(/(^|\s)#([a-zA-Z][\w-]{1,32})\b/g)) {
    tags.add(m[2]);
  }
  return Array.from(tags);
}

/** [[wikilinks]] and markdown links to other notes */
export function extractNoteLinks(markdown: string): string[] {
  const links = new Set<string>();
  for (const m of markdown.matchAll(/\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g)) {
    links.add(m[1].trim());
  }
  for (const m of markdown.matchAll(/\[[^\]]+\]\(([^)]+\.md)\)/g)) {
    links.add(m[1].replace(/^\.\//, "").trim());
  }
  return Array.from(links);
}
