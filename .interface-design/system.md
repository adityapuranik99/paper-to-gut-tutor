# Interface Design System — Paper Tutor

## Intent

**Who:** A researcher/ML practitioner doing deep-work reading sessions — evenings, weekends, focused time. Their mind is already on the ideas; the UI should disappear.

**What they do:** Read dense technical content (derivations, math, structured notes), navigate their paper library, track understanding progress, explore connections between papers.

**Feel:** Warm like a physical notebook or Kindle. Paper-white surfaces, ink-dark text. The kind of reading environment where you forget you're in a browser.

---

## Color Palette

| Token | Value | Use |
|---|---|---|
| `--bg` | `#FAFAF8` | Page background — warm off-white, paper-like |
| `--bg-sidebar` | `#F4F3F0` | Sidebar — slightly darker than page |
| `--bg-card` | `#FFFFFF` | Cards and panels |
| `--bg-code` | `#1C1917` | Code blocks — deep ink |
| `--ink` | `#1C1917` | Primary text — deep ink |
| `--ink-mid` | `#44403C` | Body text, secondary headings |
| `--ink-muted` | `#78716C` | Labels, metadata, muted chrome |
| `--ink-faint` | `#A8A29E` | Placeholders, section labels, empty states |
| `--border` | `#E7E5E4` | Default borders |
| `--border-mid` | `#D6D3D1` | Emphasized borders |
| `--accent` | `#D97706` | Amber — highlighter warmth, focus states |
| `--accent-light` | `#FEF3C7` | Amber background tint — active items |
| `--accent-hover` | `#B45309` | Darker amber for hover/active text |
| `--bg-subtle` | `#F5F4F1` | Subtle tint — inline code bg, table row hover, tag backgrounds |

**Why amber:** Highlighter on paper. Warm, academic, never cold. Connects the digital UI to the physical act of reading and annotating.

**Paper texture:** `--bg` can carry a subtle 4×4 SVG dot-grid texture on the body and paper chrome. It should read as grain, not decoration.

---

## Typography

| Token | Value | Use |
|---|---|---|
| `--font-serif` | `Georgia, 'Times New Roman', serif` | Reading content — prose, articles, understanding notes |
| `--font-sans` | `ui-sans-serif, system-ui, -apple-system, sans-serif` | Chrome — nav, labels, metadata, tables |
| `--font-mono` | `'SF Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace` | Code blocks, slugs, IDs |

**Reading mode (`.prose`):** 16.5px serif, line-height 1.78, color `--ink-mid`. Max width 720px. Georgia at this size reads like a printed journal article.

**Chrome:** 13–14px sans-serif. Never serif for navigation or metadata.

**Paper hero:** The paper title belongs in the reading area, not only in the topbar. Use a dedicated serif hero with a large headline (`clamp(2.6rem, 6vw, 4.8rem)`), serif byline, and compact uppercase metadata strip above the tab panels.

**Labels:** Section labels, table headers, tabs, chat roles, and metadata labels should be more committed: 10px uppercase sans, heavy weight, roughly `0.16em` tracking. They should feel engraved, not timid.

---

## Spacing

Base unit: 4px. Scale: 4, 8, 12, 16, 20, 24, 32, 48, 64.

Content inner padding: `32px 24px 64px`. Full-width views: `24px 28px 64px`.

---

## Elevation & Depth

Flat design. No soft shadows. Surfaces are distinguished by:
- Background color difference (sidebar vs page vs card)
- 1px borders using `--border` or `--border-mid`
- Subtle warm color steps (not grays)

Cards: `background: #FFFFFF; border: 1px solid var(--border); border-radius: 6px`

**Tactile exception:** Interactive-feeling cards and connection rows may use a hard offset hover shadow: `box-shadow: 4px 4px 0 0 #1C1917` with `transform: translate(-2px, -2px)`. This is the one intentionally assertive depth cue in the system.

---

## Border Radius

| Token | Value | Use |
|---|---|---|
| `--radius` | `6px` | Cards, containers, graph, inputs |
| `--radius-sm` | `4px` | Tags, badges, small elements |

---

## Layout Shell

Three-panel shell: sidebar + main (topbar + tabs + scrollable content).

```
┌─────────────┬────────────────────────────────┐
│   sidebar   │  topbar                        │
│             ├────────────────────────────────┤
│   nav       │  tabs (paper view only)        │
│             ├────────────────────────────────┤
│   papers    │  content-scroll                │
│   list      │    content-inner               │
│             │      (max 720px or full-width) │
└─────────────┴────────────────────────────────┘
```

---

## Sidebar

- Width expanded: `260px`, collapsed: `48px`
- Transition: `0.22s ease` on width and min-width
- State persisted in `localStorage` key `sidebar-collapsed`
- Collapsed state: shows only status-colored dots + toggle button
- Active items: `background: var(--accent-light); color: var(--accent-hover)`
- Brand icon: 24×24px amber square with white serif "P"

**Paper status dots:** 8px circles colored by status, visible in both collapsed and expanded states. This is the signature element — you can read your library's health at a glance even when the sidebar is collapsed.

---

## Status Colors

| Status | Color |
|---|---|
| `ingested` | `#94a3b8` (slate) |
| `in_progress` | `#f59e0b` (amber) |
| `understood` | `#22c55e` (green) |
| `blog_draft` | `#3b82f6` (blue) |
| `blogged` | `#8b5cf6` (purple) |

Status badges: `background: {color}22; color: {color}` — tinted background with colored text. Never solid fill.

---

## Edge Colors (Graph)

| Type | Color | Dash |
|---|---|---|
| `builds_on` | `#64748b` | solid |
| `improves` | `#0ea5e9` | solid |
| `contradicts` | `#ef4444` | `6,3` |
| `shares_concept` | `#a78bfa` | `4,4` |
| `same_author` | `#f97316` | `2,4` |
| `custom` | `#6b7280` | `8,4` |

Graph nodes: filled circle with `fill-opacity: 0.18` + colored stroke. Feels light, not heavy.

---

## Tabs (Paper View)

- Border-bottom style, not pill/box style
- Active tab: `border-bottom: 2px solid var(--accent); color: var(--accent-hover)`
- Inactive: `color: var(--ink-muted)`
- Label treatment: uppercase 10px sans with strong tracking
- State persisted in `localStorage` key `paper-tab`
- Tabs: Overview / Understanding / Article / Code / Connections / Chat

---

## Prose (Reading Mode)

```css
.prose {
  font-family: var(--font-serif);
  font-size: 16.5px;
  line-height: 1.78;
  color: var(--ink-mid);
  max-width: 720px;
}
```

- `h2` gets a bottom border: `1px solid var(--border)` — acts as a section divider
- `blockquote`: amber left border + `--accent-light` background
- `code` inline: `background: #F5F4F1; border: 1px solid var(--border)`
- `pre`: `--bg-code` (#1C1917) with `#E7E5E4` text
- `[IMAGE: ...]` markers rendered as styled placeholders with dashed border

---

## Library Table

- `border-collapse: collapse`, no outer border — let rows breathe
- Sticky `thead` with uppercase 10px labels and strong tracking
- Row hover: `background: #F5F4F1`
- Paper title links: `font-weight: 600`, no underline, hover → `--accent-hover`

---

## Search Input

- Left-padded for icon (36px left padding)
- Focus: `border-color: var(--accent); box-shadow: 0 0 0 2px rgba(217,119,6,0.12)`
- Amber focus ring — consistent with accent system

---

## D3 Hardcoded Color Equivalents

CSS custom properties can't be read in D3/JS strings. These hardcoded values are intentional and map to system tokens:

| Hardcoded | Token equivalent | Use |
|---|---|---|
| `#E7E5E4` | `--border` approx / code text | D3 tooltip text, SVG pre text |
| `#A8A29E` | `--ink-faint` | D3 tooltip labels |
| `#44403C` | `--ink-mid` | D3 node labels |
| `#FFFFFF` | `--bg-card` | SVG graph background rect |

---

## Graph Tooltip

- Background: `--bg-code` (#1C1917), text: `#E7E5E4`
- Shows on both node hover AND edge hover
- Edge tooltip shows: edge type + full label (e.g. "Shared concepts: self-attention")
- Node tooltip shows: title, status, year, concepts

---

## Empty States

Centered, `--ink-faint` color, 48px vertical padding. Icon above text. Never just raw "No data."

---

## Icons

Inline SVG only — no external icon library. 16×16 viewBox, `stroke="currentColor"`, `stroke-width="1.5"`, `stroke-linecap="round"`, `stroke-linejoin="round"`. Fill: none.

---

## What to Avoid

- No cold grays — everything biases warm (stone/slate palette, not zinc/neutral)
- No heavy drop shadows
- No solid-fill status badges — always tinted
- No external font loading — system fonts only
- No React/Vue — vanilla JS + server-rendered HTML
- No navigation bars at top — sidebar is the only chrome
