import { createHash } from 'node:crypto';
import path from 'node:path';
import { EDGE_TYPES, GRAPH_GENERATOR, SCHEMA_VERSION } from './constants.js';
import { exists, readJsonFile, writeJsonFile } from './fs-utils.js';
import { loadAllMetadata, workspacePaths } from './papers.js';
import { validateGraphEdgesFile, validateGraphNodesFile, validateTagsFile } from './schemas.js';
import { normalizeToken } from './slug.js';
import { stableHashInput } from './stable-json.js';

function normalizeAuthor(author) {
  return normalizeToken(author).replace(/-/g, '');
}

function normalizeConcept(concept) {
  return normalizeToken(concept);
}

function sortStrings(values) {
  return [...values].sort((a, b) => a.localeCompare(b));
}

function edgeDedupeKey(edge) {
  return [edge.source, edge.target, edge.type, edge.provenance.rule].join('|');
}

function canonicalPair(a, b) {
  return a.localeCompare(b) <= 0 ? [a, b] : [b, a];
}

function createEdge({ source, target, type, label, provenance }) {
  if (!EDGE_TYPES.includes(type)) {
    throw new Error(`Unsupported edge type: ${type}`);
  }

  const edge = {
    source,
    target,
    type,
    label,
    provenance,
    dedupe_key: ''
  };

  edge.dedupe_key = edgeDedupeKey(edge);
  return edge;
}

function dedupeAndSortEdges(edges) {
  const map = new Map();

  for (const edge of edges) {
    const key = edge.dedupe_key || edgeDedupeKey(edge);
    if (!map.has(key)) {
      map.set(key, { ...edge, dedupe_key: key });
    }
  }

  return [...map.values()].sort((a, b) => {
    if (a.source !== b.source) return a.source.localeCompare(b.source);
    if (a.target !== b.target) return a.target.localeCompare(b.target);
    if (a.type !== b.type) return a.type.localeCompare(b.type);
    return a.provenance.rule.localeCompare(b.provenance.rule);
  });
}

function buildNodes(metadataList) {
  return metadataList
    .map((metadata) => ({
      id: metadata.id,
      title: metadata.title,
      year: metadata.year,
      status: metadata.status,
      tags: sortStrings(metadata.tags),
      concepts: sortStrings(metadata.concepts),
      last_chat: metadata.last_chat
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

function buildTagSummary(metadataList) {
  const counter = new Map();

  for (const metadata of metadataList) {
    for (const tag of metadata.tags) {
      const key = normalizeToken(tag);
      counter.set(key, (counter.get(key) || 0) + 1);
    }
  }

  return [...counter.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function buildDeclaredLineageEdges(metadataList) {
  const edges = [];

  for (const metadata of metadataList) {
    for (const parent of metadata.lineage.builds_on) {
      const target = normalizeToken(parent);
      if (!target) continue;

      edges.push(
        createEdge({
          source: metadata.id,
          target,
          type: 'builds_on',
          label: 'Declared in metadata.lineage.builds_on',
          provenance: {
            mode: 'manual',
            rule: 'lineage_builds_on',
            details: 'edge declared in paper metadata'
          }
        })
      );
    }

    // lineage.inspired maps to edge type "improves" — there is no "inspired" edge type;
    // "improves" is the closest semantic match in the EDGE_TYPES enum.
    for (const inspired of metadata.lineage.inspired) {
      const target = normalizeToken(inspired);
      if (!target) continue;

      edges.push(
        createEdge({
          source: metadata.id,
          target,
          type: 'improves',
          label: 'Declared in metadata.lineage.inspired',
          provenance: {
            mode: 'manual',
            rule: 'lineage_inspired',
            details: 'edge declared in paper metadata'
          }
        })
      );
    }
  }

  return edges;
}

function buildConceptEdges(metadataList) {
  const edges = [];

  for (let i = 0; i < metadataList.length; i += 1) {
    for (let j = i + 1; j < metadataList.length; j += 1) {
      const left = metadataList[i];
      const right = metadataList[j];

      const leftConcepts = new Set(left.concepts.map(normalizeConcept));
      const overlap = right.concepts.map(normalizeConcept).filter((concept) => leftConcepts.has(concept));
      const overlapUnique = sortStrings([...new Set(overlap)]);

      if (overlapUnique.length === 0) {
        continue;
      }

      const [source, target] = canonicalPair(left.id, right.id);
      edges.push(
        createEdge({
          source,
          target,
          type: 'shares_concept',
          label: `Shared concepts: ${overlapUnique.join(', ')}`,
          provenance: {
            mode: 'generated',
            rule: 'concept_overlap',
            details: `overlap_count=${overlapUnique.length}`
          }
        })
      );
    }
  }

  return edges;
}

function buildAuthorEdges(metadataList) {
  const edges = [];

  for (let i = 0; i < metadataList.length; i += 1) {
    for (let j = i + 1; j < metadataList.length; j += 1) {
      const left = metadataList[i];
      const right = metadataList[j];

      const leftAuthors = new Set(left.authors.map(normalizeAuthor));
      const overlap = right.authors
        .map((author) => normalizeAuthor(author))
        .filter((authorKey) => authorKey && leftAuthors.has(authorKey));

      const overlapUnique = sortStrings([...new Set(overlap)]);
      if (overlapUnique.length === 0) {
        continue;
      }

      const [source, target] = canonicalPair(left.id, right.id);
      edges.push(
        createEdge({
          source,
          target,
          type: 'same_author',
          label: `Shared author keys: ${overlapUnique.join(', ')}`,
          provenance: {
            mode: 'generated',
            rule: 'author_normalization',
            details: `overlap_count=${overlapUnique.length}`
          }
        })
      );
    }
  }

  return edges;
}

function normalizeManualEdge(edge) {
  if (!edge || typeof edge !== 'object') {
    return null;
  }

  if (!edge.source || !edge.target || !edge.type) {
    return null;
  }

  const type = String(edge.type);
  if (!EDGE_TYPES.includes(type)) {
    return null;
  }

  const provenance = edge.provenance || {
    mode: 'manual',
    rule: 'external_manual_edge',
    details: 'preserved from existing graph/edges.json'
  };

  const normalized = {
    source: String(edge.source),
    target: String(edge.target),
    type,
    label: String(edge.label || ''),
    provenance: {
      mode: provenance.mode === 'generated' ? 'generated' : 'manual',
      rule: String(provenance.rule || 'external_manual_edge'),
      details: String(provenance.details || 'preserved from existing graph/edges.json')
    },
    dedupe_key: ''
  };

  normalized.dedupe_key = edgeDedupeKey(normalized);
  return normalized;
}

export function deriveGraphBundle(metadataList, existingManualEdges = []) {
  const nodes = buildNodes(metadataList);
  const derivedEdges = [
    ...buildDeclaredLineageEdges(metadataList),
    ...buildConceptEdges(metadataList),
    ...buildAuthorEdges(metadataList)
  ];

  const manualEdges = existingManualEdges
    .map(normalizeManualEdge)
    .filter(Boolean)
    .filter((edge) => edge.provenance.mode === 'manual');

  const edges = dedupeAndSortEdges([...derivedEdges, ...manualEdges]);
  const tags = buildTagSummary(metadataList);

  const nodesFile = {
    schema_version: SCHEMA_VERSION,
    generated_by: GRAPH_GENERATOR,
    nodes
  };

  const edgesFile = {
    schema_version: SCHEMA_VERSION,
    generated_by: GRAPH_GENERATOR,
    edges
  };

  const tagsFile = {
    schema_version: SCHEMA_VERSION,
    tags
  };

  validateGraphNodesFile(nodesFile);
  validateGraphEdgesFile(edgesFile);
  validateTagsFile(tagsFile);

  return {
    nodesFile,
    edgesFile,
    tagsFile,
    hash: createHash('sha256')
      .update(stableHashInput({ nodesFile, edgesFile, tagsFile }))
      .digest('hex')
  };
}

async function loadExistingManualEdges(rootPath) {
  const edgesPath = workspacePaths(rootPath).edgesPath;
  if (!(await exists(edgesPath))) {
    return [];
  }

  const file = await readJsonFile(edgesPath, validateGraphEdgesFile);
  return file.edges.filter((edge) => edge.provenance.mode === 'manual');
}

export async function deriveGraphFromWorkspace(rootPath) {
  const metadataList = await loadAllMetadata(rootPath);
  const manualEdges = await loadExistingManualEdges(rootPath);
  return deriveGraphBundle(metadataList, manualEdges);
}

export async function writeGraphBundle(rootPath, bundle) {
  const paths = workspacePaths(rootPath);

  const nodeChange = await writeJsonFile(paths.nodesPath, bundle.nodesFile);
  const edgeChange = await writeJsonFile(paths.edgesPath, bundle.edgesFile);
  const tagChange = await writeJsonFile(paths.tagsPath, bundle.tagsFile);

  return [
    { path: paths.nodesPath, ...nodeChange },
    { path: paths.edgesPath, ...edgeChange },
    { path: paths.tagsPath, ...tagChange }
  ];
}
