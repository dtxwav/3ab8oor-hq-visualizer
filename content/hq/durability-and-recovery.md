# Durability, append-only log, multi-device — deferred build

**Status:** Requirements captured 2026-10-17. Do **not** implement password gate or full log system until PC + bot are up and RAWI schedules it. Soft rule starts now: prefer append / never silent-delete durable notes.

## 1. Append-only capture log (serious)

Problem: curated notes (`notes.md`, vault files, state) get rewritten. A mistaken erase + forgotten detail = permanent loss.

Requirements:

- Keep a **full searchable log** of note-taking / list-update conversations of this kind (not every random research chat — HQ note captures and durable updates).
- HQ may **append** and annotate; must **not erase** log entries (no destructive rewrite of history).
- Curated views (summaries, mind maps, `notes.md`) can change; the **log is the backup of record**.
- Later: **password** before HQ pulls/reveals anything from this full history (RAWI will supply password). Not built yet — on the TODO.
- Goal: if HQ fucks up a rewrite, RAWI can recover the original from the log.

## 2. Wipe / new PC / multi-device (seamless, lossless)

Requirements:

- Uninstall Cursor, erase PC, move to a new machine → reinstall and get **everything** back with minimal ceremony.
- Same stack runnable on **multiple devices**.
- Need an explicit **framework**: what is source of truth (git vault, Agent Store, Zapier, env), backup cadence, restore checklist, secrets handling, worker identity.

## 3. Night local sync + HQ chat refresh (~4 AM)

Once the historic log exists:

- Record of capture should live **locally** (PC vault / local store) as the operating copy.
- On a schedule (ideally **~4:00 AM** Eastern while asleep; cadence TBD — not necessarily daily if smarter):
  - Flush / sync full logs locally
  - Optional **git** remote as cloud backup (“cool git function”)
  - **Clear / refresh this HQ Cursor chat** if possible so context doesn’t bloat and cause hallucinated old state — nice-to-have; not a blocker if Cursor can’t do it cleanly
- Goal: operate normally in chat; overnight, park history local + slim the HQ thread.

## 4. Standalone software goalpost

Longer-term: this whole assistant stack should become **installable outside Cursor** on any PC (app or equivalent) — not forever tied to Cursor Projects. Research + design into the general framework after core durability/graph/poll work.

## 5. Suggested extras

- Periodic **git push / remote backup** of vault + export of Agent Store critical docs.
- Document **what is NOT in the vault** today (pending-vault, Project store) so restore isn’t half-blind.
- After password log exists: test a deliberate “oops erase + recover” drill once.

## Related

- Knowledge graph research — [knowledge-graph-research](/cursor/stores/self/docs/knowledge-graph-research.md)
- Adaptive Telegram poll — [telegram-adaptive-poll](/cursor/stores/self/docs/telegram-adaptive-poll.md)
- Offline pending queue — [offline-sync](/cursor/stores/self/docs/offline-sync.md)
- EOD list-update headlines — [daily-checkins](/cursor/stores/self/docs/daily-checkins.md)
