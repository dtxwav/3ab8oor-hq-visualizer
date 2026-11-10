---
title: Change log
type: note
permalink: assistant/memory/change-log
date: 2026-11-10
tags:
- durability
- append-only
- hq
---

# Change log (append-only)

HQ durable history of **note / list updates**. Curated notes may rewrite; **this log must not erase entries**.

## Rules
- **Append only** — never rewrite or delete past entries. No silent history edits.
- Write path: append a block to today’s shard under `Daily/log/YYYY-MM-DD.md` (create the day file if missing).
- Scope: HQ note captures and durable list/State updates — not every research chat or empty poll.
- Search: plain Markdown — use Basic Memory `bm_search` / ripgrep over `Daily/log/` + this file.
- Password gate before revealing full history: **not built** (HQ-5).

## Entry shape

```markdown
### <ISO-8601 local> · <op> · <vault-relative-path>
- headline: <short what changed>
- before: <12-hex SHA256 of prior file, or —>
- after: <12-hex SHA256 of new file, or —>
- source: hq|pending-flush|eod|intake
```

`op` ∈ `create` | `update` | `move` | `annotate`. Hash = first 12 hex of SHA-256 over the whole file bytes (first-cut “snippet hash”).

## How HQ appends
1. After any vault create/update of a durable note or list (`State/`, `Inbox/`, `Memory/`, `Projects/`, `Creative/`, `Daily/` notes, Skills when intake-related).
2. Prefer MCP `bm_edit` **append** on `Daily/log/YYYY-MM-DD.md` (or `bm_write` once to create the day file).
3. Away: queue a log line with the pending item; flush into today’s shard when vault is live.
4. Do **not** rewrite older `###` blocks. Corrections = new `annotate` entry pointing at the path.

## Day shards

| Day | Path |
| --- | --- |
| 2026-11-10 | [[Daily/log/2026-11-10]] |

_Append a row when opening a new day file — never edit old rows’ meaning._

## Spec
HQ Context: `docs/append-only-log.md` · durability: `docs/durability-and-recovery.md`.