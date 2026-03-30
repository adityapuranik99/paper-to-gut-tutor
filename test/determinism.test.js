import test from 'node:test';
import assert from 'node:assert/strict';
import { cmdIngest, cmdProposeGraph } from '../src/commands.js';
import { createTempWorkspace } from './helpers.js';

async function seedWorkspace(root, order) {
  for (const item of order) {
    await cmdIngest(root, {
      ...item,
      confirm: true
    });
  }
}

const PAPER_A = {
  title: 'Paper Alpha',
  year: 2022,
  authors: 'Alice Smith, Bob Lee',
  arxiv: '2201.00001',
  concepts: 'attention,transformer',
  tags: 'nlp,foundation'
};

const PAPER_B = {
  title: 'Paper Beta',
  year: 2023,
  authors: 'Alice Smith, Carol Jones',
  arxiv: '2301.00002',
  concepts: 'attention,io-aware-attention',
  tags: 'nlp,systems'
};

test('graph derivation is deterministic across ingestion order', async () => {
  const rootOne = await createTempWorkspace();
  const rootTwo = await createTempWorkspace();

  await seedWorkspace(rootOne, [PAPER_A, PAPER_B]);
  await seedWorkspace(rootTwo, [PAPER_B, PAPER_A]);

  const proposalOne = await cmdProposeGraph(rootOne);
  const proposalTwo = await cmdProposeGraph(rootTwo);

  assert.equal(proposalOne.hash, proposalTwo.hash);
  assert.deepEqual(proposalOne.proposal.nodesFile, proposalTwo.proposal.nodesFile);
  assert.deepEqual(proposalOne.proposal.edgesFile, proposalTwo.proposal.edgesFile);
  assert.deepEqual(proposalOne.proposal.tagsFile, proposalTwo.proposal.tagsFile);
});
