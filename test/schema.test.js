import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { promises as fs } from 'node:fs';
import { cmdApplyGraph, cmdGenerateBlog, cmdIngest } from '../src/commands.js';
import { readJsonFile, writeJsonFile } from '../src/fs-utils.js';
import {
  validateChatHistory,
  validateEventRecord,
  validateGraphEdgesFile,
  validateGraphNodesFile,
  validateMetadata,
  validateTagsFile,
  validateUnderstandingMarkdown
} from '../src/schemas.js';
import { createTempWorkspace, readEvents } from './helpers.js';

test('generated artifacts satisfy strict schemas', async () => {
  const root = await createTempWorkspace();

  const ingest = await cmdIngest(root, {
    title: 'Attention Is All You Need',
    year: 2017,
    authors: 'Ashish Vaswani, Noam Shazeer',
    arxiv: '1706.03762',
    concepts: 'self-attention,multi-head-attention',
    tags: 'transformer,attention',
    confirm: true
  });

  const slug = ingest.slug;
  const metadataPath = path.join(root, 'papers', slug, 'metadata.json');
  const metadata = await readJsonFile(metadataPath, validateMetadata);

  await writeJsonFile(metadataPath, {
    ...metadata,
    status: 'understood'
  });

  await cmdGenerateBlog(root, { slug, confirm: true });
  await cmdApplyGraph(root, { confirm: true });

  await readJsonFile(path.join(root, 'papers', slug, 'metadata.json'), validateMetadata);
  await readJsonFile(path.join(root, 'papers', slug, 'chat-history.json'), validateChatHistory);

  const understanding = await fs.readFile(path.join(root, 'papers', slug, 'understanding.md'), 'utf8');
  validateUnderstandingMarkdown(understanding);

  await readJsonFile(path.join(root, 'graph', 'nodes.json'), validateGraphNodesFile);
  await readJsonFile(path.join(root, 'graph', 'edges.json'), validateGraphEdgesFile);
  await readJsonFile(path.join(root, 'graph', 'tags.json'), validateTagsFile);

  const events = await readEvents(root);
  assert.ok(events.length >= 2);
  for (const event of events) {
    validateEventRecord(event);
  }
});
