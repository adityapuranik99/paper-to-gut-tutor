import test from 'node:test';
import assert from 'node:assert/strict';
import { cmdApplyGraph, cmdIngest, cmdResume } from '../src/commands.js';
import { createTempWorkspace } from './helpers.js';

test('ingest and resume are idempotent', async () => {
  const root = await createTempWorkspace();

  const first = await cmdIngest(root, {
    title: 'FlashAttention',
    year: 2022,
    authors: 'Tri Dao',
    arxiv: '2205.14135',
    concepts: 'attention,io-aware-attention',
    confirm: true
  });

  const second = await cmdIngest(root, {
    title: 'FlashAttention',
    year: 2022,
    authors: 'Tri Dao',
    arxiv: '2205.14135',
    concepts: 'attention,io-aware-attention',
    confirm: true
  });

  assert.equal(first.changed, true);
  assert.equal(second.changed, false);
  assert.equal(first.slug, second.slug);

  const resumeA = await cmdResume(root, { slug: first.slug });
  const resumeB = await cmdResume(root, { slug: first.slug });

  assert.deepEqual(resumeA, resumeB);
});

test('graph apply is idempotent', async () => {
  const root = await createTempWorkspace();

  await cmdIngest(root, {
    title: 'BERT',
    year: 2018,
    authors: 'Jacob Devlin',
    arxiv: '1810.04805',
    concepts: 'transformer,masked-language-modeling',
    tags: 'nlp',
    confirm: true
  });

  const first = await cmdApplyGraph(root, { confirm: true });
  const second = await cmdApplyGraph(root, { confirm: true });

  assert.equal(first.changed, true);
  assert.equal(second.changed, false);
  assert.equal(first.hash, second.hash);
});
