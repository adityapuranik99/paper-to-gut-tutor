# Command Contracts (v1)

All mutating commands require `--confirm`. Without confirmation, commands return a dry-run proposal and perform zero file writes.

## `ingest`

Input:
- `--title` (required)
- `--year` (required)
- Optional: `--authors`, `--venue`, `--arxiv`, `--tags`, `--concepts`, `--builds-on`, `--inspired`, `--custom-annotations`
- Optional: `--confirm`

Output:
- Dry run: proposed slug/id, target files, and metadata payload.
- Confirmed: paper skeleton creation with `changes[]` and appended `paper_ingested` event.
- Idempotency: if paper already exists for the same canonical slug, returns `changed: false`.

## `resume`

Input:
- `--slug` (required)

Output:
- Read-only summary: metadata status, chat message count, and next pending understanding section.

## `generate-blog`

Input:
- `--slug` (required)
- Optional: `--content-type` (default `conceptual-explainer`)
- Optional: `--confirm`

Output:
- Dry run: previews + planned writes.
- Confirmed: writes `article.md`, `promo-post.md`, `blog/diagrams/specs.md`, updates status to `blog_draft`, and appends `blog_generated` event.

## `propose-graph`

Input:
- no required flags

Output:
- Read-only deterministic graph bundle (`nodesFile`, `edgesFile`, `tagsFile`) + stable hash.

## `apply-graph`

Input:
- Optional: `--confirm`

Output:
- Dry run: graph hash and counts only.
- Confirmed: writes `graph/nodes.json`, `graph/edges.json`, `graph/tags.json`, and appends `graph_applied` event.

## JSON mode

Add `--json` to any command to return machine-readable output suitable for automation.
