import path from 'node:path';
import { exists, readJsonFile, readTextFile } from '../src/fs-utils.js';
import { loadAllMetadata, paperPaths } from '../src/papers.js';
import { validateGraphEdgesFile, validateGraphNodesFile, validateMetadata } from '../src/schemas.js';

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function safeJsonForScript(data) {
  return JSON.stringify(data).replace(/<\//g, '<\\/');
}

async function readOptional(filePath, fallback = '') {
  if (!(await exists(filePath))) {
    return fallback;
  }

  return readTextFile(filePath);
}

function pageTemplate(title, body, headExtra = '') {
  const nav = `<nav><a href="/">Graph</a> | <a href="/library">Library</a></nav>`;
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${BASE_CSS}</style>${headExtra}</head><body>${nav}<main>${body}</main></body></html>`;
}

const STATUS_COLORS = {
  ingested: '#94a3b8',
  in_progress: '#f59e0b',
  understood: '#22c55e',
  blog_draft: '#3b82f6',
  blogged: '#8b5cf6'
};

const EDGE_STYLES = {
  builds_on: { color: '#64748b', dash: '' },
  improves: { color: '#0ea5e9', dash: '' },
  contradicts: { color: '#ef4444', dash: '6,3' },
  shares_concept: { color: '#a78bfa', dash: '4,4' },
  same_author: { color: '#f97316', dash: '2,4' },
  custom: { color: '#6b7280', dash: '8,4' }
};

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
  #graph-container { width: 100%; height: 520px; border: 1px solid #d7e2ec; border-radius: 8px; background: #fff; margin-bottom: 1rem; position: relative; overflow: hidden; }
  #graph-container svg { width: 100%; height: 100%; }
  .graph-tooltip { position: absolute; background: #1e293b; color: #f1f5f9; padding: 6px 10px; border-radius: 6px; font-size: 13px; pointer-events: none; opacity: 0; transition: opacity 0.15s; white-space: nowrap; }
  .legend { display: flex; flex-wrap: wrap; gap: 1rem; margin-bottom: 1rem; font-size: 13px; }
  .legend-item { display: flex; align-items: center; gap: 4px; }
  .legend-dot { width: 12px; height: 12px; border-radius: 50%; display: inline-block; }
  .legend-line { width: 20px; height: 0; border-top: 3px solid; display: inline-block; }
  .markdown-body h1 { font-size: 1.4rem; margin-top: 1.2rem; }
  .markdown-body h2 { font-size: 1.2rem; margin-top: 1rem; }
  .markdown-body h3 { font-size: 1.05rem; margin-top: 0.8rem; }
  .markdown-body code { background: #f1f5f9; padding: 0.15rem 0.3rem; border-radius: 3px; font-size: 0.9em; }
  .markdown-body pre code { background: none; padding: 0; }
  .markdown-body blockquote { border-left: 3px solid #d7e2ec; margin: 0.5rem 0; padding-left: 1rem; color: #64748b; }
  .markdown-body ul, .markdown-body ol { padding-left: 1.5rem; }
  .search-input { width: 100%; padding: 0.5rem; margin-bottom: 1rem; border: 1px solid #d7e2ec; border-radius: 6px; font-size: 14px; }
  .search-input:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 0 2px rgba(59,130,246,0.15); }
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

  const graphJson = safeJsonForScript({ nodes: nodes.nodes, edges: edges.edges });

  const statusLegend = Object.entries(STATUS_COLORS)
    .map(([status, color]) => `<span class="legend-item"><span class="legend-dot" style="background:${color}"></span>${escapeHtml(status)}</span>`)
    .join('');

  const edgeLegend = Object.entries(EDGE_STYLES)
    .map(([type, s]) => `<span class="legend-item"><span class="legend-line" style="border-color:${s.color};${s.dash ? `border-style:dashed` : ''}"></span>${escapeHtml(type)}</span>`)
    .join('');

  const nodeRows = nodes.nodes
    .map(
      (node) =>
        `<tr><td><a href="/paper/${escapeHtml(node.id)}">${escapeHtml(node.title)}</a></td><td>${escapeHtml(node.status)}</td><td>${escapeHtml(String(node.year))}</td><td>${escapeHtml(node.tags.join(', '))}</td></tr>`
    )
    .join('');

  const edgeRows = edges.edges
    .map(
      (edge) =>
        `<tr><td>${escapeHtml(edge.source)}</td><td>${escapeHtml(edge.target)}</td><td>${escapeHtml(edge.type)}</td><td>${escapeHtml(edge.provenance.rule)}</td></tr>`
    )
    .join('');

  const d3Script = `
<script>
(function() {
  var data = JSON.parse(${safeJsonForScript(graphJson)});
  var container = document.getElementById('graph-container');
  if (!data.nodes.length) { container.innerHTML = '<p style="padding:2rem;color:#94a3b8;">No papers ingested yet. Use <code>ingest --confirm</code> then <code>apply-graph --confirm</code>.</p>'; return; }
  var width = container.clientWidth;
  var height = container.clientHeight;
  var statusColors = ${safeJsonForScript(STATUS_COLORS)};
  var edgeStyles = ${safeJsonForScript(EDGE_STYLES)};

  var tooltip = document.createElement('div');
  tooltip.className = 'graph-tooltip';
  container.appendChild(tooltip);

  var svg = d3.select('#graph-container').append('svg').attr('viewBox', [0, 0, width, height]);

  var defs = svg.append('defs');
  defs.append('marker').attr('id','arrow').attr('viewBox','0 0 10 10').attr('refX',20).attr('refY',5)
    .attr('markerWidth',6).attr('markerHeight',6).attr('orient','auto-start-reverse')
    .append('path').attr('d','M 0 0 L 10 5 L 0 10 z').attr('fill','#94a3b8');

  var g = svg.append('g');

  var zoom = d3.zoom().scaleExtent([0.2, 4]).on('zoom', function(event) { g.attr('transform', event.transform); });
  svg.call(zoom);

  var nodeMap = {};
  data.nodes.forEach(function(n) { nodeMap[n.id] = n; });
  var links = data.edges.filter(function(e) { return nodeMap[e.source] && nodeMap[e.target]; })
    .map(function(e) { return { source: e.source, target: e.target, type: e.type }; });

  var sim = d3.forceSimulation(data.nodes)
    .force('link', d3.forceLink(links).id(function(d) { return d.id; }).distance(120))
    .force('charge', d3.forceManyBody().strength(-300))
    .force('center', d3.forceCenter(width / 2, height / 2))
    .force('collision', d3.forceCollide().radius(30));

  var link = g.selectAll('.link').data(links).enter().append('line')
    .attr('stroke', function(d) { return (edgeStyles[d.type] || edgeStyles.custom).color; })
    .attr('stroke-width', 1.5)
    .attr('stroke-dasharray', function(d) { return (edgeStyles[d.type] || edgeStyles.custom).dash; })
    .attr('marker-end', 'url(#arrow)');

  var node = g.selectAll('.node').data(data.nodes).enter().append('g').attr('class', 'node')
    .call(d3.drag().on('start', dragStart).on('drag', dragging).on('end', dragEnd))
    .style('cursor', 'pointer');

  node.append('circle').attr('r', 14)
    .attr('fill', function(d) { return statusColors[d.status] || '#94a3b8'; })
    .attr('stroke', '#fff').attr('stroke-width', 2);

  node.append('text').text(function(d) { return d.title.length > 20 ? d.title.slice(0, 18) + '...' : d.title; })
    .attr('dx', 18).attr('dy', 4).attr('font-size', '11px').attr('fill', '#334155');

  node.on('mouseover', function(event, d) {
    tooltip.style.opacity = '1';
    tooltip.innerHTML = '<strong>' + d.title + '</strong><br>Status: ' + d.status + '<br>Year: ' + d.year + (d.concepts.length ? '<br>Concepts: ' + d.concepts.join(', ') : '');
  }).on('mousemove', function(event) {
    var rect = container.getBoundingClientRect();
    tooltip.style.left = (event.clientX - rect.left + 12) + 'px';
    tooltip.style.top = (event.clientY - rect.top - 10) + 'px';
  }).on('mouseout', function() { tooltip.style.opacity = '0'; })
  .on('click', function(event, d) { window.location.href = '/paper/' + encodeURIComponent(d.id); });

  sim.on('tick', function() {
    link.attr('x1', function(d) { return d.source.x; }).attr('y1', function(d) { return d.source.y; })
      .attr('x2', function(d) { return d.target.x; }).attr('y2', function(d) { return d.target.y; });
    node.attr('transform', function(d) { return 'translate(' + d.x + ',' + d.y + ')'; });
  });

  function dragStart(event, d) { if (!event.active) sim.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; }
  function dragging(event, d) { d.fx = event.x; d.fy = event.y; }
  function dragEnd(event, d) { if (!event.active) sim.alphaTarget(0); d.fx = null; d.fy = null; }
})();
</script>`;

  const body = `
    <h1>Graph View</h1>
    <p class="muted">Read-only graph derived from canonical metadata files.</p>
    <div class="legend"><strong>Status:&nbsp;</strong>${statusLegend}</div>
    <div class="legend"><strong>Edges:&nbsp;</strong>${edgeLegend}</div>
    <div class="card"><strong>Nodes:</strong> ${nodes.nodes.length} | <strong>Edges:</strong> ${edges.edges.length}</div>
    <div id="graph-container"></div>
    ${d3Script}
    <details><summary style="cursor:pointer;margin-bottom:0.5rem;color:#64748b;">Show data tables</summary>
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
    </details>
  `;

  const headExtra = `<script src="https://cdn.jsdelivr.net/npm/d3@7/dist/d3.min.js"></script>`;
  return pageTemplate('Graph View', body, headExtra);
}

export async function renderLibraryView(rootPath) {
  const papers = await loadAllMetadata(rootPath);

  const rows = papers
    .map((paper) => {
      const searchText = [paper.title, String(paper.year), paper.status, ...paper.tags, ...paper.concepts].join(' ').toLowerCase();
      return `<tr data-search="${escapeHtml(searchText)}"><td><a href="/paper/${escapeHtml(paper.id)}">${escapeHtml(paper.title)}</a></td><td>${escapeHtml(String(paper.year))}</td><td>${escapeHtml(paper.status)}</td><td>${escapeHtml(paper.tags.join(', '))}</td><td>${escapeHtml(paper.last_chat)}</td></tr>`;
    })
    .join('');

  const filterScript = `
<script>
document.getElementById('library-search').addEventListener('input', function(e) {
  var q = e.target.value.toLowerCase();
  document.querySelectorAll('#library-table tbody tr').forEach(function(row) {
    row.style.display = (row.dataset.search || '').includes(q) ? '' : 'none';
  });
});
</script>`;

  const body = `
    <h1>Library View</h1>
    <p class="muted">Read-only index of all papers. Edit via CLI commands.</p>
    <input type="text" id="library-search" class="search-input" placeholder="Filter by title, tags, concepts, status...">
    <table id="library-table">
      <thead><tr><th>Title</th><th>Year</th><th>Status</th><th>Tags</th><th>Last Activity</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    ${filterScript}
  `;

  return pageTemplate('Library View', body);
}

function linkedEdgesForSlug(edges, slug) {
  return edges.edges.filter((edge) => edge.source === slug || edge.target === slug);
}

export async function renderPaperView(rootPath, slug) {
  const metadata = await readJsonFile(path.join(rootPath, 'papers', slug, 'metadata.json'), validateMetadata);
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

  const markedScript = `
<script>
(function() {
  var sections = document.querySelectorAll('[data-markdown]');
  if (typeof marked === 'undefined') {
    sections.forEach(function(el) { el.innerHTML = '<pre>' + el.textContent + '</pre>'; });
    return;
  }
  sections.forEach(function(el) {
    var raw = el.textContent;
    el.innerHTML = marked.parse(raw);
  });
})();
</script>`;

  const body = `
    <h1>Paper View: ${escapeHtml(metadata.title)}</h1>
    <p class="muted">/paper/${escapeHtml(slug)} (read-only)</p>

    <section class="card">
      <h2>Overview</h2>
      <p><strong>Status:</strong> <span style="color:${STATUS_COLORS[metadata.status] || '#94a3b8'}">${escapeHtml(metadata.status)}</span></p>
      <p><strong>Authors:</strong> ${escapeHtml(metadata.authors.join(', '))}</p>
      <p><strong>Year:</strong> ${escapeHtml(String(metadata.year))}</p>
      <p><strong>Concepts:</strong> ${escapeHtml(metadata.concepts.join(', '))}</p>
      <p><strong>Tags:</strong> ${escapeHtml(metadata.tags.join(', '))}</p>
      ${metadata.arxiv ? `<p><strong>arXiv:</strong> ${escapeHtml(metadata.arxiv)}</p>` : ''}
    </section>

    <section class="card">
      <h2>Chat</h2>
      <p><strong>Messages:</strong> ${escapeHtml(String(chat.messages?.length || 0))}</p>
      <pre>${escapeHtml(JSON.stringify(chat.messages?.slice(-5) || [], null, 2))}</pre>
    </section>

    <section class="card">
      <h2>Understanding</h2>
      <div class="markdown-body" data-markdown>${escapeHtml(understanding)}</div>
    </section>

    <section class="card">
      <h2>Blog</h2>
      <h3>Article Draft</h3>
      <div class="markdown-body" data-markdown>${escapeHtml(article)}</div>
      <h3>Promo Post</h3>
      <div class="markdown-body" data-markdown>${escapeHtml(promo)}</div>
    </section>

    <section class="card">
      <h2>Diagrams</h2>
      <pre>${escapeHtml(diagrams)}</pre>
    </section>

    <section class="card">
      <h2>Code</h2>
      <h3>model.py</h3>
      <pre>${escapeHtml(modelCode)}</pre>
      <h3>train.py</h3>
      <pre>${escapeHtml(trainCode)}</pre>
    </section>

    <section class="card">
      <h2>Connected</h2>
      ${connectedHtml ? `<ul>${connectedHtml}</ul>` : '<p class="muted">No connections yet.</p>'}
    </section>
    ${markedScript}
  `;

  const headExtra = `<script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>`;
  return pageTemplate(`Paper ${slug}`, body, headExtra);
}
