import path from 'node:path';
import { generateArticleMarkdown, generateDiagramSpecsMarkdown, generatePromoMarkdown } from './blog.js';
import { appendEvent, buildEventRecord, todayUtcDate } from './events.js';
import { deriveGraphFromWorkspace, writeGraphBundle } from './graph.js';
import { exists, readJsonFile, toPosixRelative, writeJsonFile, writeTextFileIfChanged } from './fs-utils.js';
import { assertValidTransition } from './lifecycle.js';
import {
  createMetadata,
  ensureWorkspaceScaffold,
  findByArxiv,
  listPaperSlugs,
  loadChatHistory,
  loadMetadata,
  loadUnderstanding,
  paperPaths,
  writePaperSkeleton
} from './papers.js';
import { validateMetadata } from './schemas.js';
import { computeBaseSlug, extractArxivId, resolveCollision } from './slug.js';

function summarizeChanges(rootPath, changes) {
  return changes
    .filter((change) => change.changed)
    .map((change) => ({
      path: toPosixRelative(rootPath, change.path),
      before_sha256: change.before_sha256,
      after_sha256: change.after_sha256
    }));
}

function firstPendingSection(understandingMarkdown) {
  const sections = understandingMarkdown.split('\n## ').slice(1);
  for (const section of sections) {
    const lines = section.split('\n');
    const title = lines[0].trim();
    const body = lines.slice(1).join('\n');
    if (body.includes('[TODO]')) {
      return title;
    }
  }

  return null;
}

function ensureRequired(value, name) {
  if (!value || String(value).trim().length === 0) {
    throw new Error(`Missing required argument: --${name}`);
  }
}

export async function cmdIngest(rootPath, args = {}) {
  ensureRequired(args.title, 'title');
  ensureRequired(args.year, 'year');

  await ensureWorkspaceScaffold(rootPath);

  const normalizedArxiv = extractArxivId(args.arxiv || '');
  const existingByArxiv = normalizedArxiv ? await findByArxiv(rootPath, normalizedArxiv) : null;

  const existingSlugs = await listPaperSlugs(rootPath);
  const baseSlug = computeBaseSlug({ title: args.title, year: args.year, arxiv: normalizedArxiv });

  const slug = existingByArxiv ? existingByArxiv.slug : resolveCollision(baseSlug, existingSlugs);
  const metadata = createMetadata({
    id: slug,
    title: String(args.title).trim(),
    year: Number(args.year),
    venue: args.venue || '',
    arxiv: normalizedArxiv,
    authors: args.authors || '',
    tags: args.tags || '',
    concepts: args.concepts || '',
    custom_annotations: args.custom_annotations || '',
    lineage: {
      builds_on: args.builds_on || '',
      inspired: args.inspired || ''
    }
  });

  validateMetadata(metadata);

  const files = paperPaths(rootPath, slug);
  const alreadyExists = await exists(files.metadata);

  if (!args.confirm) {
    return {
      ok: true,
      command: 'ingest',
      dry_run: true,
      requires_confirmation: true,
      proposal: {
        action: alreadyExists ? 'no-op (paper already exists)' : 'create paper skeleton',
        slug,
        id: slug,
        metadata,
        files: [
          toPosixRelative(rootPath, files.metadata),
          toPosixRelative(rootPath, files.chatHistory),
          toPosixRelative(rootPath, files.understanding),
          toPosixRelative(rootPath, files.article),
          toPosixRelative(rootPath, files.promo),
          toPosixRelative(rootPath, files.diagramSpecs),
          toPosixRelative(rootPath, files.modelPy),
          toPosixRelative(rootPath, files.trainPy)
        ]
      }
    };
  }

  if (alreadyExists) {
    const existing = await readJsonFile(files.metadata, validateMetadata);
    return {
      ok: true,
      command: 'ingest',
      dry_run: false,
      changed: false,
      slug,
      message: `Paper already exists at ${toPosixRelative(rootPath, files.base)}`,
      metadata: existing
    };
  }

  const rawChanges = await writePaperSkeleton(rootPath, slug, metadata);
  const changes = summarizeChanges(rootPath, rawChanges);

  if (changes.length > 0) {
    await appendEvent(
      rootPath,
      buildEventRecord({
        event_type: 'paper_ingested',
        command: 'ingest',
        dry_run: false,
        paper_id: slug,
        changes
      })
    );
  }

  return {
    ok: true,
    command: 'ingest',
    dry_run: false,
    changed: changes.length > 0,
    slug,
    metadata,
    changes
  };
}

export async function cmdResume(rootPath, args = {}) {
  ensureRequired(args.slug, 'slug');

  const slug = String(args.slug).trim();
  const metadata = await loadMetadata(rootPath, slug);
  const chatHistory = await loadChatHistory(rootPath, slug);
  const understanding = await loadUnderstanding(rootPath, slug);

  const nextSection = firstPendingSection(understanding);

  return {
    ok: true,
    command: 'resume',
    dry_run: true,
    slug,
    metadata: {
      id: metadata.id,
      title: metadata.title,
      status: metadata.status,
      last_chat: metadata.last_chat
    },
    chat: {
      message_count: chatHistory.messages.length
    },
    next_section: nextSection || 'complete'
  };
}

export async function cmdGenerateBlog(rootPath, args = {}) {
  ensureRequired(args.slug, 'slug');

  const slug = String(args.slug).trim();
  const files = paperPaths(rootPath, slug);
  const metadata = await loadMetadata(rootPath, slug);
  const understanding = await loadUnderstanding(rootPath, slug);

  if (metadata.status !== 'blog_draft') {
    assertValidTransition(metadata.status, 'blog_draft');
  }

  const article = generateArticleMarkdown(metadata, understanding, args.content_type || 'conceptual-explainer');
  const promo = generatePromoMarkdown(metadata);
  const specs = generateDiagramSpecsMarkdown(metadata);

  if (!args.confirm) {
    return {
      ok: true,
      command: 'generate-blog',
      dry_run: true,
      requires_confirmation: true,
      proposal: {
        slug,
        writes: [
          toPosixRelative(rootPath, files.article),
          toPosixRelative(rootPath, files.promo),
          toPosixRelative(rootPath, files.diagramSpecs),
          toPosixRelative(rootPath, files.metadata)
        ],
        next_status: 'blog_draft',
        previews: {
          article_head: article.split('\n').slice(0, 8).join('\n'),
          promo,
          diagram_specs_head: specs.split('\n').slice(0, 8).join('\n')
        }
      }
    };
  }

  const updatedMetadata = {
    ...metadata,
    status: 'blog_draft',
    last_chat: todayUtcDate()
  };

  const rawChanges = [];
  rawChanges.push({ path: files.article, ...(await writeTextFileIfChanged(files.article, article)) });
  rawChanges.push({ path: files.promo, ...(await writeTextFileIfChanged(files.promo, promo)) });
  rawChanges.push({ path: files.diagramSpecs, ...(await writeTextFileIfChanged(files.diagramSpecs, specs)) });
  rawChanges.push({ path: files.metadata, ...(await writeJsonFile(files.metadata, updatedMetadata)) });

  const changes = summarizeChanges(rootPath, rawChanges);

  if (changes.length > 0) {
    await appendEvent(
      rootPath,
      buildEventRecord({
        event_type: 'blog_generated',
        command: 'generate-blog',
        dry_run: false,
        paper_id: slug,
        changes
      })
    );
  }

  return {
    ok: true,
    command: 'generate-blog',
    dry_run: false,
    changed: changes.length > 0,
    slug,
    changes
  };
}

export async function cmdProposeGraph(rootPath) {
  await ensureWorkspaceScaffold(rootPath);
  const bundle = await deriveGraphFromWorkspace(rootPath);

  return {
    ok: true,
    command: 'propose-graph',
    dry_run: true,
    hash: bundle.hash,
    nodes: bundle.nodesFile.nodes.length,
    edges: bundle.edgesFile.edges.length,
    tags: bundle.tagsFile.tags.length,
    proposal: bundle
  };
}

export async function cmdApplyGraph(rootPath, args = {}) {
  await ensureWorkspaceScaffold(rootPath);
  const bundle = await deriveGraphFromWorkspace(rootPath);

  if (!args.confirm) {
    return {
      ok: true,
      command: 'apply-graph',
      dry_run: true,
      requires_confirmation: true,
      hash: bundle.hash,
      nodes: bundle.nodesFile.nodes.length,
      edges: bundle.edgesFile.edges.length,
      tags: bundle.tagsFile.tags.length
    };
  }

  const rawChanges = await writeGraphBundle(rootPath, bundle);
  const changes = summarizeChanges(rootPath, rawChanges);

  if (changes.length > 0) {
    await appendEvent(
      rootPath,
      buildEventRecord({
        event_type: 'graph_applied',
        command: 'apply-graph',
        dry_run: false,
        paper_id: null,
        changes
      })
    );
  }

  return {
    ok: true,
    command: 'apply-graph',
    dry_run: false,
    changed: changes.length > 0,
    hash: bundle.hash,
    changes
  };
}
