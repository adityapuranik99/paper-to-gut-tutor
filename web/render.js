import path from 'node:path';
import { exists, readJsonFile, readTextFile } from '../src/fs-utils.js';
import { loadAllMetadata, paperPaths } from '../src/papers.js';
import { validateGraphEdgesFile, validateGraphNodesFile } from '../src/schemas.js';

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function readOptional(filePath, fallback = '') {
  if (!(await exists(filePath))) {
    return fallback;
  }

  return readTextFile(filePath);
}

function pageTemplate(title, body) {
  const nav = `<nav><a href=\"/\">Graph</a> | <a href=\"/library\">Library</a></nav>`;
  return `<!doctype html>\n<html><head><meta charset=\"utf-8\"><title>${escapeHtml(title)}</title><style>${BASE_CSS}</style></head><body>${nav}<main>${body}</main></body></html>`;
}

const BASE_CSS = `
  :root { font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; }
  body { margin: 2rem; line-height: 1.4; color: #1f2937; background: linear-gradient(180deg, #fbfdff, #f2f7fb); }
  nav { margin-bottom: 1rem; font-weight: 600; }
  a { color: #0f4c81; text-decoration: none; }
  a:hover { text-decoration: underline; }
  table { border-collapse: collapse; width: 100%; background: #fff; }
  th, td { border: 1px solid #d7e2ec; padding: 0.5rem; text-align: left; }
  h1, h2, h3 { color: #0f3556; }
  .card { background: #fff; border: 1px solid #d7e2ec; border-radius: 8px; padding: 1rem; margin-bottom: 1rem; }
  pre { background: #0f172a; color: #e2e8f0; padding: 1rem; border-radius: 6px; overflow-x: auto; }
  .muted { color: #64748b; }
`;

async function loadGraph(rootPath) {
  const nodesPath = path.join(rootPath, 'graph', 'nodes.json');
  const edgesPath = path.join(rootPath, 'graph', 'edges.json');

  const nodes = await readJsonFile(nodesPath, validateGraphNodesFile);
  const edges = await readJsonFile(edgesPath, validateGraphEdgesFile);

  return { nodes, edges };
}

export async function renderGraphView(rootPath) {
  const { nodes, edges } = await loadGraph(rootPath);

  const nodeRows = nodes.nodes
    .map(
      (node) =>
        `<tr><td><a href=\"/paper/${escapeHtml(node.id)}\">${escapeHtml(node.title)}</a></td><td>${escapeHtml(node.status)}</td><td>${escapeHtml(String(node.year))}</td><td>${escapeHtml(node.tags.join(', '))}</td></tr>`
    )
    .join('');

  const edgeRows = edges.edges
    .map(
      (edge) =>
        `<tr><td>${escapeHtml(edge.source)}</td><td>${escapeHtml(edge.target)}</td><td>${escapeHtml(edge.type)}</td><td>${escapeHtml(edge.provenance.rule)}</td></tr>`
    )
    .join('');

  const body = `
    <h1>Graph View</h1>
    <p class=\"muted\">Read-only graph derived from canonical metadata files.</p>
    <div class=\"card\"><strong>Nodes:</strong> ${nodes.nodes.length} | <strong>Edges:</strong> ${edges.edges.length}</div>
    <h2>Nodes</h2>
    <table>
      <thead><tr><th>Paper</th><th>Status</th><th>Year</th><th>Tags</th></tr></thead>
      <tbody>${nodeRows}</tbody>
    </table>
    <h2>Edges</h2>
    <table>
      <thead><tr><th>Source</th><th>Target</th><th>Type</th><th>Rule</th></tr></thead>
      <tbody>${edgeRows}</tbody>
    </table>
  `;

  return pageTemplate('Graph View', body);
}

export async function renderLibraryView(rootPath) {
  const papers = await loadAllMetadata(rootPath);

  const rows = papers
    .map(
      (paper) =>
        `<tr><td><a href=\"/paper/${escapeHtml(paper.id)}\">${escapeHtml(paper.title)}</a></td><td>${escapeHtml(String(paper.year))}</td><td>${escapeHtml(paper.status)}</td><td>${escapeHtml(paper.tags.join(', '))}</td><td>${escapeHtml(paper.last_chat)}</td></tr>`
    )
    .join('');

  const body = `
    <h1>Library View</h1>
    <p class=\"muted\">Read-only index of all papers. Edit via CLI commands.</p>
    <table>
      <thead><tr><th>Title</th><th>Year</th><th>Status</th><th>Tags</th><th>Last Activity</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;

  return pageTemplate('Library View', body);
}

function linkedEdgesForSlug(edges, slug) {
  return edges.edges.filter((edge) => edge.source === slug || edge.target === slug);
}

export async function renderPaperView(rootPath, slug) {
  const metadata = await readJsonFile(path.join(rootPath, 'papers', slug, 'metadata.json'));
  const files = paperPaths(rootPath, slug);
  const chat = await readJsonFile(files.chatHistory);
  const understanding = await readOptional(files.understanding, '[missing understanding.md]');
  const article = await readOptional(files.article, '[missing article.md]');
  const promo = await readOptional(files.promo, '[missing promo-post.md]');
  const diagrams = await readOptional(files.diagramSpecs, '[missing diagram specs]');
  const modelCode = await readOptional(files.modelPy, '[missing model.py]');
  const trainCode = await readOptional(files.trainPy, '[missing train.py]');
  const graph = await loadGraph(rootPath);
  const connectedEdges = linkedEdgesForSlug(graph.edges, slug);

  const connectedHtml = connectedEdges
    .map(
      (edge) => `<li>${escapeHtml(edge.source)} -> ${escapeHtml(edge.target)} (${escapeHtml(edge.type)})</li>`
    )
    .join('');

  const body = `
    <h1>Paper View: ${escapeHtml(metadata.title)}</h1>
    <p class=\"muted\">/paper/${escapeHtml(slug)} (read-only)</p>

    <section class=\"card\">
      <h2>Overview</h2>
      <p><strong>Status:</strong> ${escapeHtml(metadata.status)}</p>
      <p><strong>Authors:</strong> ${escapeHtml(metadata.authors.join(', '))}</p>
      <p><strong>Concepts:</strong> ${escapeHtml(metadata.concepts.join(', '))}</p>
      <p><strong>Tags:</strong> ${escapeHtml(metadata.tags.join(', '))}</p>
    </section>

    <section class=\"card\">
      <h2>Chat</h2>
      <p><strong>Messages:</strong> ${escapeHtml(String(chat.messages?.length || 0))}</p>
      <pre>${escapeHtml(JSON.stringify(chat.messages?.slice(-5) || [], null, 2))}</pre>
    </section>

    <section class=\"card\">
      <h2>Understanding</h2>
      <pre>${escapeHtml(understanding)}</pre>
    </section>

    <section class=\"card\">
      <h2>Blog</h2>
      <h3>Article Draft</h3>
      <pre>${escapeHtml(article)}</pre>
      <h3>Promo Post</h3>
      <pre>${escapeHtml(promo)}</pre>
    </section>

    <section class=\"card\">
      <h2>Diagrams</h2>
      <pre>${escapeHtml(diagrams)}</pre>
    </section>

    <section class=\"card\">
      <h2>Code</h2>
      <h3>model.py</h3>
      <pre>${escapeHtml(modelCode)}</pre>
      <h3>train.py</h3>
      <pre>${escapeHtml(trainCode)}</pre>
    </section>

    <section class=\"card\">
      <h2>Connected</h2>
      <ul>${connectedHtml}</ul>
    </section>
  `;

  return pageTemplate(`Paper ${slug}`, body);
}
