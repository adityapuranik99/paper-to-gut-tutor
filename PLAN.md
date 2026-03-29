# Plan: Paper-to-Gut Tutor — Personal Research OS

## Vision

A **hybrid app** (file-based local storage + lightweight web UI) that takes you from reading a paper → deeply understanding it → creating publishable content → building a growing knowledge graph across all your research reading.

Three skills power the engine:
- **paper-tutor** — drives the understanding conversation (sections 0-8)
- **ml-paper-writing** — structures academic/technical framing
- **x-articles** + **content-types** — converts understanding into publishable blog posts

---

## Core Loops

```
PAPER INGESTION
  PDF / arXiv link / paste → stored locally
        ↓
UNDERSTANDING (Chat Loop)
  paper-tutor skill drives sections 0-8
  Chat history saved per paper as JSON
  Resumable — come back anytime and continue
  Produces: fingerprint, method breakdown, toy examples, implementation blueprint
        ↓
CONTENT CREATION (Blog Loop)
  x-articles skill + content-types framework
  Diagrams via Excalidraw/Draw.io MCP (when connected)
  Blog lives alongside paper in same directory
  Output: markdown article + promo post + diagram specs
        ↓
KNOWLEDGE SYNTHESIS (Graph Loop)
  As papers accumulate, build connections:
  - Method lineage (A builds on B)
  - Concept clusters (attention, diffusion, RLHF...)
  - Custom tags/annotations
  Lightweight web UI for graph visualization
```

---

## File Structure

```
~/paper-to-gut-tutor/
├── CLAUDE.md                      # project conventions + skill wiring
├── config.json                    # global settings
│
├── papers/
│   └── <paper-slug>/
│       ├── paper.pdf
│       ├── metadata.json          # fingerprint, tags, lineage, status
│       ├── chat-history.json      # full conversation log (resumable)
│       ├── understanding.md       # distilled notes from paper-tutor (sections 0-6)
│       ├── blog/
│       │   ├── article.md         # X article draft (from x-articles skill)
│       │   ├── promo-post.md      # promotional post for X
│       │   └── diagrams/          # diagram specs + exported images
│       └── implementation/        # code from paper-tutor section 5
│           ├── model.py
│           └── train.py
│
├── graph/
│   ├── nodes.json                 # paper nodes with metadata
│   ├── edges.json                 # relationships between papers
│   └── tags.json                  # custom tag taxonomy
│
└── web/                           # lightweight Next.js app
    ├── src/
    │   ├── app/
    │   │   ├── page.tsx           # Graph view (home)
    │   │   ├── paper/[slug]/
    │   │   │   └── page.tsx       # Paper detail view
    │   │   └── library/
    │   │       └── page.tsx       # Library list view
    │   ├── components/
    │   │   ├── GraphView.tsx      # D3/Cytoscape force graph
    │   │   ├── PaperCard.tsx      # Paper metadata card
    │   │   ├── ChatBrowser.tsx    # Chat history viewer
    │   │   ├── BlogPreview.tsx    # Rendered markdown preview
    │   │   └── LibraryTable.tsx   # Searchable paper list
    │   └── lib/
    │       ├── papers.ts          # Read paper directories
    │       ├── graph.ts           # Read/write graph JSON
    │       └── types.ts           # Shared types
    └── package.json
```

---

## Data Schema

### metadata.json (per paper)

```json
{
  "id": "attention-is-all-you-need",
  "title": "Attention Is All You Need",
  "authors": ["Vaswani", "Shazeer", "Parmar", "..."],
  "year": 2017,
  "venue": "NeurIPS",
  "arxiv": "1706.03762",
  "status": "understood",
  "tags": ["attention", "transformer", "seq2seq"],
  "concepts": ["self-attention", "positional-encoding", "multi-head-attention"],
  "lineage": {
    "builds_on": ["seq2seq-with-attention"],
    "inspired": ["bert", "gpt", "flash-attention"]
  },
  "custom_annotations": ["foundational", "must-implement"],
  "created": "2026-03-29",
  "last_chat": "2026-03-29"
}
```

### graph/edges.json

```json
[
  {
    "source": "attention-is-all-you-need",
    "target": "seq2seq-with-attention",
    "type": "builds_on",
    "label": "Replaces RNN encoder-decoder with self-attention"
  },
  {
    "source": "flash-attention",
    "target": "attention-is-all-you-need",
    "type": "improves",
    "label": "IO-aware exact attention, O(N) memory"
  }
]
```

**Edge types:**
- `builds_on` — method lineage (A extends B's architecture)
- `improves` — A improves a specific aspect of B
- `contradicts` — A challenges B's claims
- `shares_concept` — auto-generated from shared concept tags
- `same_author` — auto-generated from author overlap
- `custom` — your own annotations

---

## Knowledge Graph Design

**Why JSON over Neo4j?** For a personal research library (hundreds, not millions of papers), JSON files give you:
- Git-trackable history of how your knowledge grows
- Zero infrastructure — no database server
- Trivially parseable by the web UI
- D3 force graph or Cytoscape.js handles the visualization

**Graph features in the web UI:**
- Nodes colored by status: gray (ingested) → yellow (in-progress) → green (understood) → blue (blogged)
- Edges colored by type: solid gray (lineage) → dashed blue (concept) → dotted red (contradicts)
- Click node → paper card with links to chat, blog, implementation
- Filter by tags, concepts, status, date range
- Cluster view toggling between method lineage and concept grouping

---

## Workflow: How It All Connects

### Starting a new paper (in Claude Code, any directory)
```
> /paper-tutor
> "Here's the paper: [paste PDF / link / abstract]"
```
Claude drives the conversation through sections 0-8. Chat auto-saves to `papers/<slug>/chat-history.json`. At each stage, `understanding.md` is updated with the distilled output.

### Resuming a paper conversation
Open `~/paper-to-gut-tutor/papers/<slug>/` in Claude Code, or use the web UI to find the paper and see where you left off. The chat history JSON lets Claude pick up context.

### Creating a blog post
```
> /x-articles
> "Turn my understanding of <paper> into a technical article"
```
The x-articles skill reads `understanding.md`, selects the right content type (usually Conceptual Explainer or Technical Tutorial), and produces `article.md` + `promo-post.md`. Diagram specs are saved as `[IMAGE: description]` markers, ready for Excalidraw/Draw.io when connected.

### Updating the knowledge graph
After understanding a paper, Claude extracts concepts and proposes lineage edges based on the paper-tutor output. You confirm/edit, and `metadata.json` + `graph/edges.json` are updated. The web UI reflects changes on refresh.

---

## Web UI: Three Views

### 1. Graph View (Home)
Interactive force-directed graph. This is the "connect the dots" view.
- Pan, zoom, drag nodes
- Hover for paper title + status
- Click for full paper card
- Toggle between lineage view and concept cluster view
- Search/filter controls in sidebar

### 2. Paper View (`/paper/<slug>`)
Single paper deep-dive with tabs:
- **Overview** — metadata card, status, tags, lineage
- **Chat** — scrollable chat history browser (read-only)
- **Blog** — rendered markdown preview of the article
- **Diagrams** — gallery of diagram specs / images
- **Code** — implementation files with syntax highlighting
- **Connected** — sidebar showing related papers in the graph

### 3. Library View (`/library`)
Table of all papers with columns: title, year, status, tags, last activity.
- Sort by any column
- Full-text search across titles, concepts, annotations
- Bulk tag management
- Quick-add paper (creates skeleton directory)

---

## Diagram Integration

**With Excalidraw/Draw.io MCP connected:**
- paper-tutor section (2) auto-generates architecture diagrams
- x-articles blog gets proper visual diagrams
- Saved to `papers/<slug>/blog/diagrams/`

**Without MCP (current state):**
- Diagram specs saved as text descriptions (`[IMAGE: description]` markers)
- Ready for manual creation or future MCP integration
- The plan works fully without diagrams — they're an enhancement, not a blocker

---

## Implementation Milestones

### M1: Project scaffolding + CLAUDE.md
- Create directory structure (`papers/`, `graph/`, `web/`)
- Write CLAUDE.md with project conventions, skill wiring instructions
- Create `config.json` with default settings
- Create template `metadata.json` and empty graph files

### M2: Paper-tutor integration (chat persistence)
- Build the chat-history save/load mechanism
- Auto-create paper directory on new paper ingestion
- Auto-populate `metadata.json` from paper-tutor section (0) output
- Auto-update `understanding.md` as sections complete

### M3: Blog pipeline
- Wire x-articles skill to consume `understanding.md`
- Auto-generate `article.md` using appropriate content type
- Generate `promo-post.md`
- Save diagram specs to `blog/diagrams/`

### M4: Knowledge graph data layer
- Build graph JSON schema (nodes.json, edges.json, tags.json)
- Auto-extract concepts and propose lineage from paper-tutor output
- CLI/Claude commands to add/edit edges manually
- Auto-generate `shares_concept` and `same_author` edges

### M5: Web UI — Graph view
- Next.js app with D3 or Cytoscape.js force graph
- Reads from `graph/` and `papers/` directories
- Node coloring by status, edge coloring by type
- Click-through to paper detail
- Filter/search sidebar

### M6: Web UI — Paper view + Library view
- Chat history browser (renders chat-history.json)
- Blog preview (renders article.md)
- Library table with search, sort, filter
- Connected papers sidebar on paper view

### M7: Polish + integrations
- Excalidraw/Draw.io MCP integration for diagram generation
- Static blog export option (for future publishing to Astro/Hugo)
- Graph analytics: most connected concepts, reading gaps, orphan papers
