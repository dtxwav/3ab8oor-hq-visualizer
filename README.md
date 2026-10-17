# 3ab8oor — personal notes

Local UI for **personal notes and life data**: search, browse areas, context / mind maps. Web-first Next.js — same app on `localhost` and later as a website.

**Not** an Agent Store browser. Agent tab is a thin slot only.

## Run locally

```bash
npm install
npm run sync          # refresh vault markdown into content/hq/vault
npm run dev           # http://0.0.0.0:43129
```

Open **[http://127.0.0.1:43129](http://127.0.0.1:43129)**. Auto-detects `C:\Users\Andree Cote\basic-memory` on this PC.

## Vault path

Primary data is the **basic-memory** Markdown vault:

| Priority | Path |
| --- | --- |
| 1 | `VAULT_PATH` or `HQ_VAULT_PATH` env |
| 2 | Windows default `C:\Users\Andree Cote\basic-memory` (when on that PC) |
| 3 | Project `internal/vault-mirror/` (cloud export / post-flush mirror) |
| 4 | Seeded `content/hq/vault/` snapshot |

```bash
# On rawi-pc / anywhere the vault is mounted:
VAULT_PATH="C:\Users\Andree Cote\basic-memory" npm run sync
npm run dev
```

JSON mirror: `GET /api/hq`.

## Product surface

Tabbed app shell (default **Summary**). No long-scroll document page.

| Tab | Role |
| --- | --- |
| **Summary** | Folder-organized vault overview — every note with a short gist |
| **Map** | Full-viewport React Flow graph (nodes + wires) |
| **Browse** | Folder / note tree — click to open a note |
| **Search** | Full-text over live vault → open note |
| **Agent** | Thin panel placeholder only |

## Stack (mind map)

| Piece | Role |
| --- | --- |
| **@xyflow/react** | Interactive canvas |
| **@dagrejs/dagre** | Auto tree layout |
| **markmap** | Optional outline tab |
| Next.js + Tailwind + shadcn/ui | App shell |

## Repo

https://github.com/dtxwav/3ab8oor-hq-visualizer
