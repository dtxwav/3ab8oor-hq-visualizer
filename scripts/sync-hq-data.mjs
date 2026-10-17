#!/usr/bin/env node
/**
 * Sync personal notes Markdown into content/hq for the 3ab8oor notes UI.
 *
 * Default: HQ_STORE_PATH or /cursor/stores/self (temporary cloud mount) or local snapshots.
 * Copies curated files so the GUI can run offline / deploy without the live vault.
 *
 * Usage:
 *   npm run sync
 *   HQ_STORE_PATH=/path/to/notes npm run sync
 */

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const outDir = join(root, "content", "hq");

const candidates = [
  process.env.HQ_STORE_PATH,
  "/cursor/stores/self",
  join(root, ".hq-store"),
].filter(Boolean);

const storeRoot = candidates.find((p) => existsSync(p));

if (!storeRoot) {
  console.warn(
    "[sync-hq-data] No notes root found. Keeping existing content/hq snapshots.",
  );
  console.warn(
    "  Set HQ_STORE_PATH to your store root (notes.md, docs/, internal/).",
  );
  process.exit(0);
}

const files = [
  { from: "notes.md", to: "notes.md" },
  { from: "docs/state-now.md", to: "state-now.md" },
  { from: "docs/knowledge-graph-research.md", to: "knowledge-graph-research.md" },
  { from: "docs/durability-and-recovery.md", to: "durability-and-recovery.md" },
  { from: "docs/telegram-adaptive-poll.md", to: "telegram-adaptive-poll.md" },
  { from: "internal/pending-vault/QUEUE.md", to: "pending-vault/QUEUE.md" },
];

mkdirSync(join(outDir, "pending-vault", "items"), { recursive: true });

let copied = 0;
for (const { from, to } of files) {
  const src = join(storeRoot, from);
  const dest = join(outDir, to);
  if (!existsSync(src)) {
    console.warn(`[sync-hq-data] missing: ${from}`);
    continue;
  }
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(src, dest);
  copied += 1;
}

const itemsDir = join(storeRoot, "internal", "pending-vault", "items");
const itemsOut = join(outDir, "pending-vault", "items");
if (existsSync(itemsDir)) {
  for (const name of readdirSync(itemsDir)) {
    if (!name.endsWith(".md")) continue;
    copyFileSync(join(itemsDir, name), join(itemsOut, name));
    copied += 1;
  }
}

const meta = {
  syncedAt: new Date().toISOString(),
  storeRoot,
  filesCopied: copied,
};
writeFileSync(join(outDir, "sync-meta.json"), JSON.stringify(meta, null, 2));

console.log(`[sync-hq-data] synced ${copied} files from ${storeRoot} → content/hq`);
console.log(`[sync-hq-data] ${readFileSync(join(outDir, "sync-meta.json"), "utf8").trim()}`);
