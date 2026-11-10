---
title: New PC Cursor install playbook
type: note
permalink: assistant/docs-new-pc-cursor-install
---

# New PC — Cursor HQ install playbook

**Purpose:** Restore the **Cursor-on-this-PC** personal-assistant stack (HQ Project 3ab8oor) after a wipe, new machine, or fresh Cursor install. Trigger phrase: *“this is a new PC, install everything.”*

**This is not:** a standalone app / `.exe` outside Cursor. That is a later goalpost. This pass is **Cursor + stack restore** only.

**HQ-only writes:** Only Project **3ab8oor** may write this vault. Other chats/projects stay read-only.

---

## Inventory (sources of truth)

| Piece | Where it lives | Default path / ID | Restore path |
| ----- | -------------- | ----------------- | ------------ |
| Vault (`basic-memory`) | Git Markdown vault on disk (+ remote when configured) | Windows: `C:\Users\Andree Cote\basic-memory` (`%USERPROFILE%\basic-memory`). Basic Memory project name: `assistant` | Clone/pull to known path; register with `basic-memory project add`; wire Basic Memory MCP |
| HQ Project + Agent Store | Cursor Project **3ab8oor** / cloud Agent Store | Project store holds `docs/`, `preferences.md`, `notes.md`, `internal/` | Sign into **same Cursor account**; open **same Project** (do not recreate unless forced — subscriptions live on the Project) |
| Notes OS app | GitHub `dtxwav/3ab8oor-hq-visualizer` | Clone under user home or a code folder; run `npm run sync && npm run dev` → `http://127.0.0.1:43129` | Clone; `npm i`; set `VAULT_PATH` / `HQ_VAULT_PATH` if auto-detect fails |
| Zapier MCP (Gmail + Telegram) | mcp.zapier.com + Cursor MCP | Assistant Gmail: `3ab8oordtx@gmail.com`. TG bot: `@DTX3ab8oorBot`. RAWI chat_id: `8046491346`. Personal ping email: `dtxwav@gmail.com` | Re-auth Zapier MCP in Cursor; reconnect Gmail + Telegram apps if prompted |
| Self-hosted worker | Cursor private worker on Windows | Worker name: **`rawi-pc`** (this machine) | Install/approve worker on the machine that should own vault writes; patch `better-sqlite3` if Windows CLI still broken (see § Path / env defaults) |
| Path / env defaults | Documented here + Notes OS auto-detect | `VAULT_PATH` / `HQ_VAULT_PATH` → vault root; Notes OS port **43129** | Prefer auto-detect of `%USERPROFILE%\basic-memory`; only set env if detect fails |
| Secrets / IDs | HQ `preferences.md` + messaging docs (Agent Store) | Chat ids, bot handle, emails — **not** a vault secrets file yet | Already in Project prefs; do not invent a second secrets store this pass |
| Timers / subscriptions | **This Project’s** subscriptions (morning/EOD digests, TG poll) | See HQ `docs/daily-checkins.md`, `docs/messaging.md` | Prefer **keep the same Project**. If a new Project replaces it, re-create subscriptions manually |

---

## Ordered install steps

When RAWI says **“new PC, install everything”**, HQ runs this top-to-bottom and reports a green/red checklist at the end.

| # | Step | Who | Auto vs click |
| - | ---- | --- | ------------- |
| 1 | Install / open **Cursor**; sign in with the **same account** that owns Project 3ab8oor | RAWI | **Needs RAWI click** (account login) |
| 2 | Open Project **3ab8oor** (HQ). Confirm Agent Store docs load (`preferences.md`, `docs/hq-instructions.md`) | RAWI + HQ | RAWI opens Project; HQ verifies store |
| 3 | Clone or pull vault to `C:\Users\Andree Cote\basic-memory` (or `%USERPROFILE%\basic-memory`). If no remote yet: copy from backup / existing machine, then add a remote when ready | HQ (via worker/shell) | **Auto** if remote + credentials work; else RAWI provides backup/path |
| 4 | Install Basic Memory + register project (commands below) | HQ | **Auto** where tools allow |
| 5 | Wire Cursor MCP `basic-memory` (global `%USERPROFILE%\.cursor\mcp.json`) → full Cursor restart → confirm MCP green | HQ writes config; RAWI restarts | Config **auto**; restart **needs RAWI click** |
| 6 | Connect **Zapier MCP** in Cursor Settings → Tools & MCP. Re-auth Gmail (`3ab8oordtx@gmail.com`) + Telegram (`@DTX3ab8oorBot`) if prompted | RAWI | **Needs RAWI click** (OAuth) |
| 7 | Install / approve self-hosted worker **`rawi-pc`** on this Windows PC if it should own vault writes. Apply Windows `agent worker` sqlite patch only if start fails (community workaround; may break on CLI updates) | RAWI approve; HQ can attempt start | Install/approve **needs RAWI**; patch **HQ** if needed |
| 8 | Clone Notes OS: `https://github.com/dtxwav/3ab8oor-hq-visualizer` → `npm i` → `npm run sync && npm run dev`. Confirm Map at `http://127.0.0.1:43129`. Set `VAULT_PATH` only if auto-detect misses the vault | HQ | **Auto** if `gh`/git + npm available |
| 9 | Verify messaging **text** path: Zapier Telegram read/send for chat_id `8046491346` (inbound poll + outbound reply). Skip voice | HQ | **Auto** once Zapier auth is green |
| 10 | Confirm Project subscriptions still exist (morning briefing, EOD, TG poll). Do **not** recreate on a duplicate Project | HQ check | **Auto** check; recreate only if Project was replaced (**ask RAWI**) |
| 11 | Report **Done-when** checklist (below) green/red. Stop. Do not polish Notes OS UI or chase TG voice | HQ | **Auto** |

### Step 4 — Basic Memory register (PowerShell)

```powershell
$env:Path = "$env:USERPROFILE\.local\bin;$env:Path"
basic-memory project add assistant "$env:USERPROFILE\basic-memory"
basic-memory project default assistant
basic-memory status
```

### Path / env defaults

| Setting | Windows default | Notes |
| ------- | --------------- | ----- |
| Vault root | `C:\Users\Andree Cote\basic-memory` | `%USERPROFILE%\basic-memory` |
| Basic Memory project | `assistant` | Must match MCP |
| Notes OS URL | `http://127.0.0.1:43129` | Local Next.js |
| `VAULT_PATH` / `HQ_VAULT_PATH` | Same as vault root | Only if auto-detect fails |
| Worker name | `rawi-pc` | Machine that owns durable vault writes |
| MCP basic-memory command | `uvx --prerelease=allow basic-memory mcp` via `%USERPROFILE%\.local\bin\uvx.exe` | See historical Windows setup notes in Agent Store `docs/windows-setup.md` |

### What RAWI does once per machine

- Sign into Cursor (same account / Project).
- Approve Zapier MCP + Gmail/Telegram OAuth if prompted.
- Install/approve **`rawi-pc`** if this machine should own vault writes.
- Point vault path / env only if auto-detect fails.
- Restart Cursor after MCP config changes.

### What HQ does without babysitting

- Clone/pull vault + Notes OS repo.
- Register Basic Memory project; wire env / ports.
- Verify vault read, Notes OS Map, Telegram **text** path.
- Report green/red checklist. Never ask RAWI to paste CLI logs as a relay.

---

## Done-when checklist

All three must be green before calling the install done:

- [ ] **Vault readable** — Basic Memory MCP (or `rawi-pc`) can read `State/now.md` / list vault folders under `C:\Users\Andree Cote\basic-memory`.
- [ ] **TG text path** — Zapier can read/send Telegram for RAWI (`8046491346` / `@DTX3ab8oorBot`). Voice inbound is **out of scope**.
- [ ] **Notes OS Map loads** — `npm run sync && npm run dev` → Map tab at `http://127.0.0.1:43129` against the live vault.

Optional hygiene (not blockers for “usable HQ”):

- [ ] Vault `git status` clean enough; remote configured and pushable when a remote exists.
- [ ] Worker `rawi-pc` online if this PC is the write owner.
- [ ] Morning/EOD/TG subscriptions still attached to Project 3ab8oor.

---

## Out of scope (this pass)

- **No Notes OS UI changes** — Map/Browse/Search polish is parked; do not touch the visualizer PR/app code for install.
- **No Telegram voice inbound fix** — text only; voice parked.
- **No standalone `.exe` / non-Cursor installer** — longer goalpost; not this playbook.
- **No rewrite of existing vault notes** — additive docs only when extending this playbook.
- **No duplicate HQ Project** — keep 3ab8oor so subscriptions and Agent Store stay intact.

---

## Related (Agent Store / vault)

- Agent Store summary: Project `docs/new-pc-install.md` (short user-facing twin of this playbook).
- Durability / multi-device requirements: Agent Store `docs/durability-and-recovery.md` (deferred full log + password gate).
- Offline pending writes: Agent Store `docs/offline-sync.md`.
- HQ standing orders: Agent Store `docs/hq-instructions.md`.
- Vault write ban for non-HQ: `RULES.md`, `Memory/hq-write-policy.md`.
