# 3ab8oor — personal notes

Local UI for **personal notes and life data**: search, browse areas, context / mind maps, and talk to the HQ agent. Web-first Next.js — same app on `localhost` and later as a website.

## Run locally

```bash
npm install
npm run sync          # refresh local note snapshots into content/hq
npm run dev           # http://0.0.0.0:43127
```

Open **[http://127.0.0.1:43127](http://127.0.0.1:43127)**.

## Product surface

| Surface | Role |
| --- | --- |
| **Search** | Find across notes / vault |
| **Browse** | Areas: Now, Shop, Creative, Startup, Research, Life |
| **Map** | Interactive React Flow mind map of note relationships |
| **Agent** | Talk to HQ (stub panel in v0) |

## Stack (mind map)

| Piece | Role |
| --- | --- |
| **@xyflow/react** (React Flow) | Primary interactive canvas — pan/zoom, hubs, wires |
| **@dagrejs/dagre** | Auto tree layout |
| **markmap-lib + markmap-view** | Optional outline tab from Markdown |
| Next.js + Tailwind + shadcn/ui | App shell |

Inspiration only (not embedded): Knogra, Dumbnote freeform graphs.

## Data

Notes sync from Markdown (PC vault target; temporary local snapshots under `content/hq` until the vault is live). Override with:

```bash
HQ_STORE_PATH=/path/to/notes npm run sync
```

JSON mirror: `GET /api/hq`.

## Repo

https://github.com/dtxwav/3ab8oor-hq-visualizer
