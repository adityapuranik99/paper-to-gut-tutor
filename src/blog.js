import { UNDERSTANDING_SECTIONS } from './constants.js';

function readSectionBodies(understandingMarkdown) {
  const bodies = new Map();

  const parts = understandingMarkdown.split('\n## ');
  for (let i = 1; i < parts.length; i += 1) {
    const chunk = parts[i];
    const lines = chunk.split('\n');
    const sectionTitle = lines[0].trim();
    const body = lines.slice(1).join('\n').trim();
    bodies.set(sectionTitle, body);
  }

  return bodies;
}

function firstNonTodo(text, fallback) {
  if (!text || text.includes('[TODO]')) {
    return fallback;
  }

  return text;
}

export function generateArticleMarkdown(metadata, understandingMarkdown, contentType = 'conceptual-explainer') {
  const sections = readSectionBodies(understandingMarkdown);
  const sectionSummaries = UNDERSTANDING_SECTIONS.map((sectionTitle) => {
    const body = sections.get(sectionTitle) || '';
    return {
      title: sectionTitle,
      body: firstNonTodo(body, 'This section is pending completion in the understanding workflow.')
    };
  });

  const conceptList = metadata.concepts.length > 0 ? metadata.concepts.join(', ') : 'none yet';
  const tagsList = metadata.tags.length > 0 ? metadata.tags.join(', ') : 'none yet';

  const body = sectionSummaries
    .map((section) => `## ${section.title}\n\n${section.body}\n`)
    .join('\n');

  return `# ${metadata.title}: Paper-to-Gut Walkthrough\n\n` +
    `**Content type:** ${contentType}\n\n` +
    `**Paper ID:** ${metadata.id}\n\n` +
    `**Core concepts:** ${conceptList}\n\n` +
    `**Tags:** ${tagsList}\n\n` +
    `## Why This Paper Matters\n\n` +
    `This draft was generated from your structured understanding notes and is intended for refinement before publication.\n\n` +
    body;
}

export function generatePromoMarkdown(metadata) {
  const concepts = metadata.concepts.slice(0, 3);
  const conceptPhrase = concepts.length > 0 ? concepts.join(', ') : 'core ideas';

  return [
    `New draft: ${metadata.title}`,
    '',
    `I just turned my paper notes into a structured article covering ${conceptPhrase}.`,
    `Paper id: ${metadata.id}`,
    '',
    '#research #ml #papernotes'
  ].join('\n');
}

export function generateDiagramSpecsMarkdown(metadata) {
  const concepts = metadata.concepts.length > 0 ? metadata.concepts : ['main method'];

  const lines = [
    '# Diagram Specs',
    '',
    `Paper: ${metadata.title} (${metadata.id})`,
    '',
    '1. [IMAGE: High-level method overview with inputs, core blocks, and outputs.]',
    '2. [IMAGE: Training/inference flow with data pipeline and optimization loop.]'
  ];

  for (const concept of concepts.slice(0, 3)) {
    lines.push(`- [IMAGE: Visual explanation for concept \"${concept}\".]`);
  }

  return `${lines.join('\n')}\n`;
}
