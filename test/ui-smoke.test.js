import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { cmdApplyGraph, cmdGenerateBlog, cmdIngest } from '../src/commands.js';
import { readJsonFile, writeJsonFile } from '../src/fs-utils.js';
import { validateMetadata } from '../src/schemas.js';
import { createTempWorkspace } from './helpers.js';
import { renderGraphView, renderLibraryView, renderPaperView } from '../web/render.js';

test('read-only web views render expected content', async () => {
  const root = await createTempWorkspace();

  const ingest = await cmdIngest(root, {
    title: 'UI Paper',
    year: 2024,
    authors: 'Dora Engineer',
    arxiv: '2401.12345',
    tags: 'ux,visualization',
    concepts: 'graph,knowledge',
    confirm: true
  });

  const slug = ingest.slug;
  const metadataPath = path.join(root, 'papers', slug, 'metadata.json');
  const metadata = await readJsonFile(metadataPath, validateMetadata);
  await writeJsonFile(metadataPath, { ...metadata, status: 'understood' });

  await cmdGenerateBlog(root, { slug, confirm: true });
  await cmdApplyGraph(root, { confirm: true });

  const graphHtml = await renderGraphView(root);
  const libraryHtml = await renderLibraryView(root);
  const paperHtml = await renderPaperView(root, slug);

  assert.match(graphHtml, /Graph View/);
  assert.match(graphHtml, /Read-only graph/);
  assert.match(libraryHtml, /Library View/);
  assert.match(libraryHtml, /UI Paper/);
  assert.match(paperHtml, /Paper View: UI Paper/);
  assert.match(paperHtml, /Overview/);
  assert.match(paperHtml, /Chat/);
  assert.match(paperHtml, /Blog/);
  assert.match(paperHtml, /Connected/);

  assert.equal(graphHtml.includes('<form'), false);
  assert.equal(libraryHtml.includes('<form'), false);
  assert.equal(paperHtml.includes('<form'), false);
});
