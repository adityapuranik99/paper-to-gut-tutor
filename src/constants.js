export const SCHEMA_VERSION = 1;

export const DEFAULT_ACTOR = 'paper-to-gut-cli';

export const STATUS_ORDER = [
  'ingested',
  'in_progress',
  'understood',
  'blog_draft',
  'blogged'
];

export const STATUS_TRANSITIONS = {
  ingested: ['in_progress'],
  in_progress: ['understood'],
  understood: ['blog_draft'],
  blog_draft: ['blogged'],
  blogged: []
};

export const EDGE_TYPES = [
  'builds_on',
  'improves',
  'contradicts',
  'shares_concept',
  'same_author',
  'custom'
];

export const UNDERSTANDING_SECTIONS = [
  '0. Fingerprint',
  '1. Problem Framing',
  '2. Method Breakdown',
  '3. Math & Derivation',
  '4. Toy Example',
  '5. Implementation Blueprint',
  '6. Failure Modes',
  '7. Evaluation Notes',
  '8. Teach-Back Summary'
];

export const GRAPH_GENERATOR = 'paper-to-gut-cli/derive-graph-v1';
