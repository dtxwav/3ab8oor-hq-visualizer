#!/usr/bin/env node
/**
 * Sync personal notes into content/hq for the 3ab8oor notes UI.
 *
 * Priority:
 *   1. VAULT_PATH / HQ_VAULT_PATH — basic-memory Markdown vault root
 *   2. Windows default: C:\Users\Andree Cote\basic-memory (when on that PC)
 *   3. Local .vault/ checkout
 *   4. Seed content/hq/vault from pending-vault + HQ cache (cloud / offline)
 *
 * Usage:
 *   npm run sync
 *   VAULT_PATH=/path/to/basic-memory npm run sync
 */

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const outDir = join(root, "content", "hq");
const vaultOut = join(outDir, "vault");

const WINDOWS_DEFAULT =
  process.platform === "win32"
    ? join(process.env.USERPROFILE || "C:\\Users\\Andree Cote", "basic-memory")
    : null;

const vaultCandidates = [
  process.env.VAULT_PATH,
  process.env.HQ_VAULT_PATH,
  WINDOWS_DEFAULT,
  join(root, ".vault"),
].filter(Boolean);

const hqCacheCandidates = [
  process.env.HQ_CACHE_PATH,
  "/cursor/stores/self",
  join(root, ".hq-cache"),
].filter(Boolean);

function isVaultRoot(p) {
  if (!p || !existsSync(p)) return false;
  // basic-memory layout: State/, Projects/, Daily/, or any .md tree
  return (
    existsSync(join(p, "State")) ||
    existsSync(join(p, "Projects")) ||
    existsSync(join(p, "Daily")) ||
    existsSync(join(p, "Creative")) ||
    hasMarkdown(p)
  );
}

/** Prefer an exported mirror of basic-memory when the live PC path isn't mounted. */
function findVaultMirror(hqCache) {
  if (!hqCache) return null;
  const candidates = [
    join(hqCache, "internal", "vault-mirror"),
    join(hqCache, "vault-mirror"),
  ];
  return candidates.find(isVaultRoot) || null;
}

function hasMarkdown(dir, depth = 0) {
  if (depth > 3 || !existsSync(dir)) return false;
  for (const name of readdirSync(dir)) {
    if (name.startsWith(".")) continue;
    const full = join(dir, name);
    let st;
    try {
      st = statSync(full);
    } catch {
      continue;
    }
    if (st.isFile() && name.endsWith(".md")) return true;
    if (st.isDirectory() && hasMarkdown(full, depth + 1)) return true;
  }
  return false;
}

function walkMarkdown(dir, base = dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (name.startsWith(".") || name === "node_modules" || name === "hq-chat") {
      continue;
    }
    const full = join(dir, name);
    let st;
    try {
      st = statSync(full);
    } catch {
      continue;
    }
    if (st.isDirectory()) walkMarkdown(full, base, out);
    else if (name.endsWith(".md")) out.push(relative(base, full).split(sep).join("/"));
  }
  return out;
}

function ensureDir(p) {
  mkdirSync(p, { recursive: true });
}

function copyTreeMarkdown(srcRoot, destRoot) {
  const files = walkMarkdown(srcRoot);
  let n = 0;
  for (const rel of files) {
    const src = join(srcRoot, rel);
    const dest = join(destRoot, rel);
    ensureDir(dirname(dest));
    copyFileSync(src, dest);
    n += 1;
  }
  return { count: n, files };
}

function findHqCache() {
  return hqCacheCandidates.find((p) => existsSync(join(p, "notes.md")) || existsSync(join(p, "docs")));
}

function stripFrontmatter(text) {
  return text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, "");
}

function seedVaultFromCache(hqCache) {
  ensureDir(vaultOut);
  let seeded = 0;
  const sources = [];

  const stateSrc = hqCache
    ? join(hqCache, "docs", "state-now.md")
    : null;
  if (stateSrc && existsSync(stateSrc)) {
    ensureDir(join(vaultOut, "State"));
    writeFileSync(join(vaultOut, "State", "now.md"), readFileSync(stateSrc, "utf8"));
    seeded += 1;
    sources.push("State/now.md ← docs/state-now.md");
  }

  const prefsSrc = hqCache ? join(hqCache, "preferences.md") : null;
  if (prefsSrc && existsSync(prefsSrc)) {
    ensureDir(join(vaultOut, "Memory"));
    writeFileSync(
      join(vaultOut, "Memory", "preferences.md"),
      `# Memory — preferences\n\n${readFileSync(prefsSrc, "utf8")}`,
    );
    seeded += 1;
    sources.push("Memory/preferences.md ← preferences.md");
  }

  // Materialize pending/flushed vault items into their target paths
  const queuePath = hqCache
    ? join(hqCache, "internal", "pending-vault", "QUEUE.md")
    : null;
  const pendingRoot = hqCache
    ? join(hqCache, "internal", "pending-vault")
    : null;
  const itemDirs = pendingRoot
    ? [join(pendingRoot, "items"), join(pendingRoot, "flushed")].filter(
        (d) => existsSync(d),
      )
    : [];

  for (const itemsDir of itemDirs) {
    for (const name of readdirSync(itemsDir)) {
      if (!name.endsWith(".md")) continue;
      const raw = readFileSync(join(itemsDir, name), "utf8");
      const targetMatch = raw.match(/^target:\s*(.+)$/m);
      const target = (targetMatch?.[1] || `Inbox/${name}`).trim();
      const dest = join(vaultOut, target);
      ensureDir(dirname(dest));
      if (existsSync(dest) && target.endsWith("someday.md")) {
        const existing = readFileSync(dest, "utf8");
        const body = stripFrontmatter(raw).trim();
        if (!existing.includes(body.slice(0, 80))) {
          writeFileSync(
            dest,
            `${existing.trim()}\n\n---\n\n## Capture (${name})\n\n${body}\n`,
          );
        }
      } else if (!existsSync(dest)) {
        writeFileSync(dest, stripFrontmatter(raw).trim() + "\n");
      }
      seeded += 1;
      sources.push(`${target} ← ${relative(pendingRoot, join(itemsDir, name))}`);
    }
  }

  // A few HQ research docs → Research/ so Search/Map have real threads
  if (hqCache) {
    const researchMap = [
      ["docs/knowledge-graph-research.md", "Research/knowledge-graph.md"],
      ["docs/durability-and-recovery.md", "Research/durability.md"],
      ["docs/pa-organization-os.md", "Memory/pa-organization-os.md"],
      ["docs/offline-sync.md", "Skills/offline-sync.md"],
    ];
    for (const [from, to] of researchMap) {
      const src = join(hqCache, from);
      if (!existsSync(src)) continue;
      const dest = join(vaultOut, to);
      ensureDir(dirname(dest));
      copyFileSync(src, dest);
      seeded += 1;
      sources.push(`${to} ← ${from}`);
    }
  }

  // Keep pending/flushed queue copy for Browse history
  if (queuePath && existsSync(queuePath)) {
    ensureDir(join(outDir, "pending-vault", "items"));
    ensureDir(join(outDir, "pending-vault", "flushed"));
    copyFileSync(queuePath, join(outDir, "pending-vault", "QUEUE.md"));
    for (const sub of ["items", "flushed"]) {
      const srcDir = join(pendingRoot, sub);
      if (!existsSync(srcDir)) continue;
      for (const name of readdirSync(srcDir)) {
        if (!name.endsWith(".md")) continue;
        copyFileSync(join(srcDir, name), join(outDir, "pending-vault", sub, name));
      }
    }
  }

  return { seeded, sources, queuePath };
}

// --- main ---

ensureDir(outDir);
ensureDir(join(outDir, "pending-vault", "items"));

const hqCache = findHqCache();
const liveVault =
  vaultCandidates.find(isVaultRoot) || findVaultMirror(hqCache);
let mode = "seed";
let filesCopied = 0;
let vaultFiles = [];
let seedSources = [];

if (liveVault) {
  mode = liveVault.includes("vault-mirror") ? "mirror" : "vault";
  // Fresh vault snapshot
  if (existsSync(vaultOut)) {
    rmSync(vaultOut, { recursive: true, force: true });
  }
  ensureDir(vaultOut);
  const result = copyTreeMarkdown(liveVault, vaultOut);
  filesCopied = result.count;
  vaultFiles = result.files;
  console.log(
    `[sync-hq-data] ${mode} → content/hq/vault (${filesCopied} md) from ${liveVault}`,
  );
} else {
  // Rebuild seed vault from HQ cache + pending
  if (existsSync(vaultOut)) {
    rmSync(vaultOut, { recursive: true, force: true });
  }
  const seed = seedVaultFromCache(hqCache);
  filesCopied = seed.seeded;
  seedSources = seed.sources;
  vaultFiles = walkMarkdown(vaultOut);
  console.log(
    `[sync-hq-data] no live vault — seeded ${filesCopied} notes into content/hq/vault`,
  );
  console.warn(
    "[sync-hq-data] Set VAULT_PATH to basic-memory root for full vault (e.g. C:\\\\Users\\\\Andree Cote\\\\basic-memory).",
  );
  for (const s of seedSources) console.log(`  · ${s}`);
}

  // Always refresh notes.md + state + pending queue when HQ cache present
if (hqCache) {
  const extras = [
    { from: "notes.md", to: "notes.md" },
    { from: "docs/state-now.md", to: "state-now.md" },
  ];
  for (const { from, to } of extras) {
    const src = join(hqCache, from);
    if (!existsSync(src)) continue;
    copyFileSync(src, join(outDir, to));
    filesCopied += 1;
  }
  const pendingRoot = join(hqCache, "internal", "pending-vault");
  const queuePath = join(pendingRoot, "QUEUE.md");
  if (existsSync(queuePath)) {
    ensureDir(join(outDir, "pending-vault", "items"));
    ensureDir(join(outDir, "pending-vault", "flushed"));
    copyFileSync(queuePath, join(outDir, "pending-vault", "QUEUE.md"));
    for (const sub of ["items", "flushed"]) {
      const srcDir = join(pendingRoot, sub);
      if (!existsSync(srcDir)) continue;
      for (const name of readdirSync(srcDir)) {
        if (!name.endsWith(".md")) continue;
        copyFileSync(
          join(srcDir, name),
          join(outDir, "pending-vault", sub, name),
        );
        filesCopied += 1;
      }
    }
  }
}

const meta = {
  syncedAt: new Date().toISOString(),
  mode,
  vaultRoot: liveVault || null,
  hqCacheRoot: hqCache || null,
  vaultOut: "content/hq/vault",
  filesCopied,
  vaultFileCount: vaultFiles.length,
  vaultFiles: vaultFiles.slice(0, 200),
  seedSources: seedSources.slice(0, 50),
};
writeFileSync(join(outDir, "sync-meta.json"), JSON.stringify(meta, null, 2));
console.log(`[sync-hq-data] meta → content/hq/sync-meta.json (${meta.vaultFileCount} vault files)`);
