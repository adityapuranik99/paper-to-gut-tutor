# Paper-to-Gut Tutor Conventions

## Canonical data model

- `papers/<slug>/metadata.json` is canonical for per-paper state.
- `graph/*.json` is fully derived from paper metadata.
- Every mutating operation must append one event record to `events.log.jsonl`.

## Workflow commands

- `ingest`: create or reuse a paper workspace.
- `resume`: read-only summary of where to continue.
- `generate-blog`: draft article + promo + diagram specs.
- `propose-graph`: read-only derivation preview.
- `apply-graph`: write deterministic graph artifacts.

## Write safety

- Mutating commands require explicit `--confirm`.
- Dry-runs must not change repository-tracked files.
