import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { promises as fs } from 'node:fs';
import { cmdApplyGraph, cmdGenerateBlog, cmdIngest } from '../src/commands.js';
import { readJsonFile, writeJsonFile } from '../src/fs-utils.js';
import { validateMetadata } from '../src/schemas.js';
import { createTempWorkspace, fileExists, readEvents } from './helpers.js';

test('ingest without --confirm writes nothing', async () => {
  const root = await createTempWorkspace();

  const result = await cmdIngest(root, {
    title: 'Test Paper',
    year: 2020,
    authors: 'Author A',
    confirm: false
  });

  assert.equal(result.requires_confirmation, true);
  const slug = result.proposal.slug;
  const metadataPath = path.join(root, 'papers', slug, 'metadata.json');
  assert.equal(await fileExists(metadataPath), false);

  const events = await readEvents(root);
  assert.equal(events.length, 0);
});

test('generate-blog without --confirm writes nothing', async () => {
  const root = await createTempWorkspace();

  const ingest = await cmdIngest(root, {
    title: 'Paper X',
    year: 2021,
    authors: 'Author B',
    arxiv: '2101.00001',
    confirm: true
  });

  const slug = ingest.slug;
  const files = {
    article: path.join(root, 'papers', slug, 'blog', 'article.md'),
    metadata: path.join(root, 'papers', slug, 'metadata.json')
  };

  const metadata = await readJsonFile(files.metadata, validateMetadata);
  await writeJsonFile(files.metadata, { ...metadata, status: 'understood' });

  const beforeArticle = await fs.readFile(files.article, 'utf8');
  const beforeMetadata = await fs.readFile(files.metadata, 'utf8');

  const result = await cmdGenerateBlog(root, { slug, confirm: false });
  assert.equal(result.requires_confirmation, true);

  const afterArticle = await fs.readFile(files.article, 'utf8');
  const afterMetadata = await fs.readFile(files.metadata, 'utf8');

  assert.equal(afterArticle, beforeArticle);
  assert.equal(afterMetadata, beforeMetadata);
});

test('apply-graph without --confirm writes nothing', async () => {
  const root = await createTempWorkspace();

  await cmdIngest(root, {
    title: 'Graph Paper',
    year: 2023,
    authors: 'Author C',
    confirm: true
  });

  const nodesPath = path.join(root, 'graph', 'nodes.json');
  const edgesPath = path.join(root, 'graph', 'edges.json');

  const beforeNodes = await fs.readFile(nodesPath, 'utf8');
  const beforeEdges = await fs.readFile(edgesPath, 'utf8');

  const result = await cmdApplyGraph(root, { confirm: false });
  assert.equal(result.requires_confirmation, true);

  const afterNodes = await fs.readFile(nodesPath, 'utf8');
  const afterEdges = await fs.readFile(edgesPath, 'utf8');

  assert.equal(afterNodes, beforeNodes);
  assert.equal(afterEdges, beforeEdges);
});
