# Paper-to-Gut Tutor v1 Hardening

CLI-first personal research OS with canonical file storage and read-only web UI.

## What is implemented

- Canonical per-paper metadata in `papers/<slug>/metadata.json`
- Deterministic graph derivation to `graph/*.json`
- Strict schema versioning (`schema_version: 1`)
- Lifecycle states and transition checks
- Human-in-the-loop write gate via `--confirm`
- Audit trail in `events.log.jsonl`
- Read-only web UI views: `/`, `/library`, `/paper/:slug`
- Node built-in test suite for schema, idempotency, confirmation gates, determinism, UI smoke, and corruption handling

## Quick start

```bash
npm test
node src/cli.js ingest --title "Attention Is All You Need" --year 2017 --authors "Ashish Vaswani, Noam Shazeer" --arxiv 1706.03762 --confirm
node src/cli.js propose-graph --json
node src/cli.js apply-graph --confirm
node web/server.js
```

## Lifecycle state machine

`ingested -> in_progress -> understood -> blog_draft -> blogged`

`generate-blog --confirm` transitions `understood -> blog_draft`.
