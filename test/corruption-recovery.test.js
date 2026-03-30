import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { promises as fs } from 'node:fs';
import { cmdIngest, cmdResume } from '../src/commands.js';
import { createTempWorkspace } from './helpers.js';
import { renderGraphView } from '../web/render.js';

test('resume fails clearly on malformed metadata JSON', async () => {
  const root = await createTempWorkspace();

  const ingest = await cmdIngest(root, {
    title: 'Broken Paper',
    year: 2024,
    authors: 'Tester',
    arxiv: '2402.11111',
    confirm: true
  });

  const metadataPath = path.join(root, 'papers', ingest.slug, 'metadata.json');
  await fs.writeFile(metadataPath, '{"schema_version": 1,', 'utf8');

  await assert.rejects(
    () => cmdResume(root, { slug: ingest.slug }),
    /Invalid JSON|Schema validation failed/
  );
});

test('resume fails clearly when understanding.md is missing', async () => {
  const root = await createTempWorkspace();

  const ingest = await cmdIngest(root, {
    title: 'Missing Understanding',
    year: 2025,
    authors: 'Tester',
    confirm: true
  });

  const understandingPath = path.join(root, 'papers', ingest.slug, 'understanding.md');
  await fs.rm(understandingPath);

  await assert.rejects(() => cmdResume(root, { slug: ingest.slug }), /Could not read|ENOENT/);
});

test('graph view fails clearly on malformed graph JSON', async () => {
  const root = await createTempWorkspace();
  const edgesPath = path.join(root, 'graph', 'edges.json');
  await fs.writeFile(edgesPath, 'not-json', 'utf8');

  await assert.rejects(() => renderGraphView(root), /Invalid JSON/);
});
