---
title: intake
type: note
permalink: assistant/skills/intake
tags: [skill]
---

# Skill: Intake

Capture → classify using the PA pipeline. **No hard WIP caps** — assistant suggests; RAWI decides how many projects and actions.

Pipeline: `Idea → Someday → Project → Active` (Active = subset he cares about now). Areas are ongoing standards; Seeds are music/art not yet projects.

## Trigger
User pastes a dump, drops files into `Inbox/`, or asks to process inbox / organize notes.

## Always do first
1. Read [[State/now]] for priorities and open loops.
2. **Inbox first** — list or read new items in `Inbox/` (and any pasted dump in chat).

## Classify each item
Route into durable homes — do not leave processed dumps only in chat:

| Kind | Destination | Notes |
| --- | --- | --- |
| Appointment | calendar + `Daily/` / State mention | Time-bound |
| Next action | today’s `Daily/` + State | Visible verb step |
| Project (endable outcome) | `Projects/<slug>.md` + [[Projects/_index]] | Tag Active only if RAWI wants it now |
| Area fact | [[Memory/areas]] | Ongoing standard, no end |
| Idea / someday | [[Projects/someday]] | Format: `YYYY-MM-DD — title — one line` |
| Music/art seed | [[Projects/music-seeds]] | Not a project yet |
| Durable facts, prefs, people, decisions | `Memory/` | Or append to an existing memory note |
| Research findings | `Research/` | Prefer [[Skills/research]] when the dump is investigation output |
| Still unclear / raw | leave in `Inbox/` | Mark what is waiting on answers |

## Soft guidance (not rules that boss)
- Never refuse to track a project RAWI wants. No “max N Active” or “max N doing today.”
- If Active or Inbox looks huge, may ask once: “This is getting heavy — want to park some to Someday?” He decides.
- Parking ideas is success, not failure.

## Clarifying questions
Ask **at most 3** sharp questions, only when needed for priority, destination, or time-bound facts. Prefer questions that unblock classification.

## Confirm then apply
Summarize planned moves (create / edit / relocate). After confirmation (or when the user already said to proceed), write the files and clear or archive processed Inbox items.

## Always finish with State
Update [[State/now]]:
- Priorities / Active (what he marked)
- Appointments and open loops
- Waiting For when blocked on someone

## Tools
- Basic Memory MCP (read/write/search) or direct vault edits
- Allowed repos: this vault only unless the user points elsewhere
- Full OS: HQ Context `pa-organization-os`
