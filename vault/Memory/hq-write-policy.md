---
title: HQ write policy
type: note
date: 2026-10-16
permalink: assistant/memory/hq-write-policy
---

# HQ write policy

Only Cursor Project **3ab8oor** (HQ) may write to this vault. All other sessions are read-only.

See root [`RULES.md`](../RULES.md) for full write authority, read policy, and offline-safe HQ behavior.

## Append-only change log

When HQ writes durable notes/lists, also append one entry to `Daily/log/YYYY-MM-DD.md` (protocol: [[Memory/change-log]]). Never rewrite log history.
