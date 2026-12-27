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

async function loadGraph(rootPath) {
  const nodesPath = path.join(rootPath, 'graph', 'nodes.json');
  const edgesPath = path.join(rootPath, 'graph', 'edges.json');
  const nodes = await readJsonFile(nodesPath, validateGraphNodesFile);
  const edges = await readJsonFile(edgesPath, validateGraphEdgesFile);
  return { nodes, edges };
}

const STATUS_COLORS = {
  ingested: '#94a3b8',
  in_progress: '#f59e0b',
  understood: '#22c55e',
  blog_draft: '#3b82f6',
  blogged: '#8b5cf6'
};

const STATUS_LABELS = {
  ingested: 'Ingested',
  in_progress: 'In Progress',
  understood: 'Understood',
  blog_draft: 'Blog Draft',
  blogged: 'Blogged'
};

const EDGE_STYLES = {
  builds_on: { color: '#64748b', dash: '' },
  improves: { color: '#0ea5e9', dash: '' },
  contradicts: { color: '#ef4444', dash: '6,3' },
  shares_concept: { color: '#a78bfa', dash: '4,4' },
  same_author: { color: '#f97316', dash: '2,4' },
  custom: { color: '#6b7280', dash: '8,4' }
};

// Design system:
// Foundation: warm off-white #FAFAF8 (paper), deep ink #1C1917
// Accent: amber #D97706 (highlighter warmth)
// Chrome: slate-200 for borders, slate-400 for muted text
// Elevation: flat + subtle warm shadows, no heavy drop shadows
// Typography: Georgia serif for content, system-ui for chrome/nav
// Spacing: 4px base unit

const DESIGN_CSS = `
  /* === Reset & Root === */
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg: #FAFAF8;
    --bg-sidebar: #F4F3F0;
    --bg-card: #FFFFFF;
    --bg-code: #1C1917;
    --ink: #1C1917;
    --ink-mid: #44403C;
    --ink-muted: #78716C;
    --ink-faint: #A8A29E;
    --border: #E7E5E4;
    --border-mid: #D6D3D1;
    --accent: #D97706;
    --accent-light: #FEF3C7;
    --accent-hover: #B45309;
    --bg-subtle: #F5F4F1;
    --sidebar-width: 260px;
    --sidebar-collapsed: 48px;
    --content-max: 720px;
    --font-serif: Georgia, 'Times New Roman', serif;
    --font-sans: ui-sans-serif, system-ui, -apple-system, sans-serif;
    --font-mono: 'SF Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace;
    --radius: 6px;
    --radius-sm: 4px;
    --label-track: 0.16em;
    --bg-texture: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='4' viewBox='0 0 4 4'%3E%3Cpath fill='%231C1917' fill-opacity='0.045' d='M1 3h1v1H1V3zm2-2h1v1H3V1z'/%3E%3C/svg%3E");
  }

  html, body {
    height: 100%;
    background-color: var(--bg);
    background-image: var(--bg-texture);
    color: var(--ink);
    font-family: var(--font-sans);
    font-size: 15px;
    line-height: 1.6;
    -webkit-font-smoothing: antialiased;
  }

  /* === Layout Shell === */
  .shell {
    display: flex;
    height: 100vh;
    overflow: hidden;
  }

  /* === Sidebar === */
  .sidebar {
    width: var(--sidebar-width);
    min-width: var(--sidebar-width);
    background: var(--bg-sidebar);
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    transition: width 0.22s ease, min-width 0.22s ease;
    overflow: hidden;
    position: relative;
    z-index: 10;
  }

  .sidebar.collapsed {
    width: var(--sidebar-collapsed);
    min-width: var(--sidebar-collapsed);
  }

  .sidebar-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px;
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
    gap: 8px;
  }

  .sidebar-brand {
    display: flex;
    align-items: center;
    gap: 8px;
    overflow: hidden;
    white-space: nowrap;
    text-decoration: none;
    color: inherit;
    min-width: 0;
  }

  .sidebar-brand-icon {
    width: 24px;
    height: 24px;
    flex-shrink: 0;
    background: var(--accent);
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: 13px;
    font-weight: 700;
    font-family: var(--font-serif);
  }

  .sidebar-brand-text {
    font-size: 13px;
    font-weight: 600;
    color: var(--ink);
    white-space: nowrap;
    overflow: hidden;
    opacity: 1;
    transition: opacity 0.15s ease;
  }

  .sidebar.collapsed .sidebar-brand-text {
    opacity: 0;
    pointer-events: none;
  }

  .sidebar-toggle {
    background: none;
    border: none;
    cursor: pointer;
    color: var(--ink-muted);
    padding: 4px;
    border-radius: var(--radius-sm);
    display: flex;
    align-items: center;
    flex-shrink: 0;
    transition: background 0.1s, color 0.1s;
  }

  .sidebar-toggle:hover {
    background: var(--border);
    color: var(--ink);
  }

  .sidebar-nav {
    padding: 8px 0;
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }

  .sidebar-nav-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 7px 12px;
    text-decoration: none;
    color: var(--ink-mid);
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
    border-radius: 0;
    transition: background 0.1s, color 0.1s;
    overflow: hidden;
  }

  .sidebar-nav-item:hover {
    background: var(--border);
    color: var(--ink);
  }

  .sidebar-nav-item.active {
    background: var(--accent-light);
    color: var(--accent-hover);
    font-weight: 600;
  }

  .sidebar-nav-item svg {
    flex-shrink: 0;
    width: 16px;
    height: 16px;
  }

  .sidebar-nav-item span {
    opacity: 1;
    transition: opacity 0.15s ease;
    overflow: hidden;
  }

  .sidebar.collapsed .sidebar-nav-item span {
    opacity: 0;
    pointer-events: none;
  }

  .sidebar-section-label {
    padding: 10px 12px 4px;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: var(--label-track);
    text-transform: uppercase;
    color: var(--ink-mid);
    white-space: nowrap;
    overflow: hidden;
    opacity: 1;
    transition: opacity 0.15s;
  }

  .sidebar.collapsed .sidebar-section-label {
    opacity: 0;
  }

  .sidebar-papers {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    padding-bottom: 12px;
  }

  .sidebar-papers::-webkit-scrollbar {
    width: 4px;
  }

  .sidebar-papers::-webkit-scrollbar-track {
    background: transparent;
  }

  .sidebar-papers::-webkit-scrollbar-thumb {
    background: var(--border-mid);
    border-radius: 2px;
  }

  .sidebar-paper-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 7px 12px;
    text-decoration: none;
    color: var(--ink-mid);
    font-size: 13px;
    white-space: nowrap;
    overflow: hidden;
    transition: background 0.1s, color 0.1s;
    line-height: 1.3;
  }

  .sidebar-paper-item:hover {
    background: var(--border);
    color: var(--ink);
  }

  .sidebar-paper-item.active {
    background: var(--accent-light);
    color: var(--accent-hover);
    font-weight: 600;
  }

  .paper-status-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
    display: block;
  }

  .sidebar-paper-title {
    overflow: hidden;
    text-overflow: ellipsis;
    opacity: 1;
    transition: opacity 0.15s;
    line-height: 1.4;
  }

  .sidebar.collapsed .sidebar-paper-title {
    opacity: 0;
  }

  /* === Main Content Area === */
  .main {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    min-width: 0;
  }

  .topbar {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 24px;
    border-bottom: 1px solid var(--border);
    background-color: var(--bg);
    background-image: var(--bg-texture);
    flex-shrink: 0;
    min-height: 48px;
  }

  .topbar-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--ink);
    flex: 1;
  }

  .topbar-badge {
    font-size: 11px;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 20px;
    white-space: nowrap;
  }

  .breadcrumb {
    font-size: 10px;
    color: var(--ink-muted);
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 800;
    letter-spacing: var(--label-track);
    text-transform: uppercase;
    white-space: nowrap;
  }

  .breadcrumb a {
    color: var(--ink-muted);
    text-decoration: none;
  }

  .breadcrumb a:hover {
    color: var(--ink);
  }

  .content-scroll {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
  }

  .content-scroll::-webkit-scrollbar {
    width: 6px;
  }

  .content-scroll::-webkit-scrollbar-track {
    background: transparent;
  }

  .content-scroll::-webkit-scrollbar-thumb {
    background: var(--border-mid);
    border-radius: 3px;
  }

  .content-inner {
    padding: 32px 24px 64px;
    max-width: calc(var(--content-max) + 48px);
  }

  /* Full-width layouts (graph, library) */
  .content-inner.full-width {
    max-width: none;
    padding: 24px 28px 64px;
  }

  /* === Typography (reading mode) === */
  .prose {
    font-family: var(--font-serif);
    font-size: 16.5px;
    line-height: 1.78;
    color: var(--ink-mid);
  }

  .prose h1 {
    font-size: 1.7rem;
    font-weight: 700;
    color: var(--ink);
    line-height: 1.25;
    margin-bottom: 0.5rem;
    margin-top: 2rem;
    letter-spacing: -0.02em;
  }

  .prose h1:first-child { margin-top: 0; }

  .prose h2 {
    font-size: 1.25rem;
    font-weight: 700;
    color: var(--ink);
    margin-top: 2.2rem;
    margin-bottom: 0.6rem;
    line-height: 1.3;
    padding-bottom: 0.4rem;
    border-bottom: 1px solid var(--border);
  }

  .prose h3 {
    font-size: 0.95rem;
    font-weight: 700;
    color: var(--ink-mid);
    margin-top: 1.6rem;
    margin-bottom: 0.3rem;
    font-family: var(--font-sans);
    letter-spacing: 0.02em;
    text-transform: uppercase;
  }

  .prose p { margin-bottom: 1rem; }

  .prose strong {
    font-weight: 700;
    color: var(--ink);
  }

  .prose em { font-style: italic; }

  .prose a {
    color: var(--accent-hover);
    text-decoration: underline;
    text-decoration-color: var(--accent);
    text-underline-offset: 3px;
  }

  .prose a:hover { color: var(--accent); }

  .prose ul, .prose ol {
    padding-left: 1.6rem;
    margin-bottom: 1rem;
  }

  .prose li { margin-bottom: 0.3rem; }

  .prose blockquote {
    border-left: 3px solid var(--accent);
    margin: 1.2rem 0;
    padding: 0.6rem 1rem;
    background: var(--accent-light);
    border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
    font-style: italic;
    color: var(--ink-mid);
  }

  .prose code {
    font-family: var(--font-mono);
    font-size: 0.85em;
    background: var(--bg-subtle);
    border: 1px solid var(--border);
    padding: 0.1em 0.35em;
    border-radius: 3px;
    color: var(--ink);
  }

  .prose pre {
    background: var(--bg-code);
    color: #E7E5E4;
    padding: 1.2rem 1.4rem;
    border-radius: var(--radius);
    overflow-x: auto;
    margin: 1.2rem 0;
    font-family: var(--font-mono);
    font-size: 0.87rem;
    line-height: 1.65;
  }

  .prose pre code {
    background: none;
    border: none;
    padding: 0;
    font-size: inherit;
    color: inherit;
  }

  .prose hr {
    border: none;
    border-top: 1px solid var(--border);
    margin: 2rem 0;
  }

  /* Image placeholders */
  .prose .image-placeholder {
    background: var(--bg-subtle);
    border: 1px dashed var(--border-mid);
    border-radius: var(--radius);
    padding: 1.2rem;
    margin: 1.2rem 0;
    font-family: var(--font-sans);
    font-size: 13px;
    color: var(--ink-faint);
    font-style: normal;
  }

  /* === Cards and Panels === */
  .card {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 20px;
    margin-bottom: 16px;
    transition: transform 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease;
  }

  .card:hover {
    border-color: var(--border-mid);
    box-shadow: 4px 4px 0 0 var(--ink);
    transform: translate(-2px, -2px);
  }

  .card-title {
    font-size: 10px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: var(--label-track);
    color: var(--ink-mid);
    margin-bottom: 10px;
    font-family: var(--font-sans);
  }

  .meta-grid {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 4px 12px;
    font-size: 14px;
    line-height: 1.5;
  }

  .meta-label {
    font-weight: 800;
    font-size: 10px;
    color: var(--ink-muted);
    font-family: var(--font-sans);
    white-space: nowrap;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }

  .meta-value {
    color: var(--ink);
    font-family: var(--font-sans);
  }

  /* === Tabs === */
  .tabs {
    display: flex;
    gap: 0;
    border-bottom: 1px solid var(--border);
    padding: 0 24px;
    background-color: var(--bg);
    background-image: var(--bg-texture);
    flex-shrink: 0;
    overflow-x: auto;
  }

  .tabs::-webkit-scrollbar { display: none; }

  .tab-btn {
    background: none;
    border: none;
    border-bottom: 2px solid transparent;
    padding: 11px 14px 10px;
    cursor: pointer;
    font-size: 10px;
    font-weight: 800;
    color: var(--ink-muted);
    white-space: nowrap;
    transition: color 0.1s, border-color 0.1s;
    font-family: var(--font-sans);
    letter-spacing: var(--label-track);
    text-transform: uppercase;
    margin-bottom: -1px;
  }

  .tab-btn:hover { color: var(--ink); }

  .tab-btn.active {
    color: var(--accent-hover);
    border-bottom-color: var(--accent);
    font-weight: 600;
  }

  .tab-panel { display: none; }
  .tab-panel.active { display: block; }

  /* === Status badge === */
  .status-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    font-weight: 600;
    padding: 3px 9px;
    border-radius: 20px;
    font-family: var(--font-sans);
  }

  /* === Tags === */
  .tag {
    display: inline-block;
    font-size: 11px;
    font-weight: 500;
    padding: 2px 7px;
    border-radius: 3px;
    background: var(--bg-subtle);
    border: 1px solid var(--border);
    color: var(--ink-mid);
    margin: 2px;
    font-family: var(--font-sans);
  }

  /* === Library Table === */
  .lib-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;
    font-family: var(--font-sans);
  }

  .lib-table thead th {
    text-align: left;
    padding: 8px 12px;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: var(--label-track);
    text-transform: uppercase;
    color: var(--ink-mid);
    border-bottom: 2px solid var(--border);
    background: var(--bg);
    position: sticky;
    top: 0;
    z-index: 1;
  }

  .lib-table tbody td {
    padding: 10px 12px;
    border-bottom: 1px solid var(--border);
    vertical-align: middle;
    color: var(--ink-mid);
  }

  .lib-table tbody tr:last-child td { border-bottom: none; }

  .lib-table tbody tr:hover td { background: var(--bg-subtle); }

  .lib-table td a {
    color: var(--ink);
    text-decoration: none;
    font-weight: 600;
    font-size: 14px;
  }

  .lib-table td a:hover { color: var(--accent-hover); }

  /* === Search === */
  .search-wrap {
    position: relative;
    margin-bottom: 16px;
  }

  .search-input {
    width: 100%;
    padding: 8px 12px 8px 36px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    font-size: 14px;
    background: var(--bg-card);
    color: var(--ink);
    font-family: var(--font-sans);
    transition: border-color 0.15s, box-shadow 0.15s;
  }

  .search-input:focus {
    outline: none;
    border-color: var(--accent);
    box-shadow: 0 0 0 2px rgba(217,119,6,0.12);
  }

  .search-icon {
    position: absolute;
    left: 10px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--ink-faint);
    pointer-events: none;
  }

  /* === Graph container === */
  #graph-container {
    width: 100%;
    height: 560px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--bg-card);
    position: relative;
    overflow: hidden;
  }

  #graph-container svg { width: 100%; height: 100%; }

  .graph-tooltip {
    position: absolute;
    background: var(--bg-code);
    color: #E7E5E4;
    padding: 7px 11px;
    border-radius: var(--radius);
    font-size: 12px;
    font-family: var(--font-sans);
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.12s;
    white-space: nowrap;
    line-height: 1.5;
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 14px;
    font-size: 12px;
    font-family: var(--font-sans);
    color: var(--ink-mid);
  }

  .legend-item {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .legend-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    display: inline-block;
    flex-shrink: 0;
  }

  .legend-line {
    width: 18px;
    height: 0;
    border-top: 2px solid;
    display: inline-block;
    flex-shrink: 0;
  }

  /* === Section headings === */
  .section-heading {
    font-size: 10px;
    font-weight: 800;
    letter-spacing: var(--label-track);
    text-transform: uppercase;
    color: var(--ink-mid);
    margin-bottom: 12px;
    font-family: var(--font-sans);
  }

  /* === Empty state === */
  .empty-state {
    text-align: center;
    padding: 48px 24px;
    color: var(--ink-faint);
    font-size: 14px;
    font-family: var(--font-sans);
  }

  .empty-state p { margin-top: 8px; }

  .muted { color: var(--ink-muted); font-size: 13px; font-family: var(--font-sans); }

  /* === Connections list === */
  .connection-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 14px;
    border-radius: var(--radius-sm);
    font-size: 13px;
    font-family: var(--font-sans);
    color: var(--ink-mid);
    background: var(--bg-card);
    border: 1px solid var(--border);
    margin-bottom: 6px;
    transition: transform 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease;
  }

  .connection-item:hover {
    border-color: var(--border-mid);
    box-shadow: 4px 4px 0 0 var(--ink);
    transform: translate(-2px, -2px);
  }

  .connection-type {
    font-size: 10px;
    font-weight: 800;
    padding: 2px 7px;
    border-radius: 3px;
    background: var(--bg-subtle);
    color: var(--ink-muted);
    border: 1px solid var(--border);
    white-space: nowrap;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  /* === Chat messages === */
  .chat-msg {
    margin-bottom: 14px;
    font-family: var(--font-sans);
    font-size: 14px;
    line-height: 1.6;
  }

  .chat-role {
    font-size: 10px;
    font-weight: 800;
    letter-spacing: var(--label-track);
    text-transform: uppercase;
    color: var(--ink-mid);
    margin-bottom: 3px;
  }

  .chat-content {
    color: var(--ink-mid);
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 8px 12px;
  }

  /* === Code Block (standalone, outside prose) === */
  .code-block {
    background: var(--bg-code);
    color: #E7E5E4;
    padding: 1.2rem 1.4rem;
    border-radius: var(--radius);
    overflow-x: auto;
    font-family: var(--font-mono);
    font-size: 13px;
    line-height: 1.6;
    margin: 0;
  }

  /* === Filter Panel === */
  .filter-panel {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 10px 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-family: var(--font-sans);
  }

  .filter-row {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }

  .filter-label {
    font-size: 10px;
    font-weight: 800;
    letter-spacing: var(--label-track);
    text-transform: uppercase;
    color: var(--ink-mid);
    white-space: nowrap;
    min-width: 52px;
    flex-shrink: 0;
  }

  .filter-group {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    flex: 1;
  }

  .filter-btn, .cluster-btn {
    background: none;
    border: 1px solid var(--border);
    border-radius: 3px;
    padding: 3px 9px;
    font-size: 12px;
    font-family: var(--font-sans);
    color: var(--ink-muted);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    transition: background 0.1s, color 0.1s, border-color 0.1s;
    white-space: nowrap;
  }

  .filter-btn:hover, .cluster-btn:hover {
    background: var(--border);
    color: var(--ink);
  }

  .filter-btn.active, .cluster-btn.active {
    background: var(--accent-light);
    border-color: var(--accent);
    color: var(--accent-hover);
    font-weight: 600;
  }

  .filter-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  .clear-btn {
    background: none;
    border: none;
    font-size: 12px;
    font-family: var(--font-sans);
    color: var(--ink-faint);
    cursor: pointer;
    padding: 3px 6px;
    border-radius: 3px;
    margin-left: auto;
    transition: color 0.1s;
  }

  .clear-btn:hover { color: var(--ink-mid); }

  .paper-hero {
    margin-bottom: 26px;
    padding-bottom: 24px;
    border-bottom: 1px solid var(--border-mid);
  }

  .paper-kicker {
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--ink-mid);
    margin-bottom: 10px;
    font-family: var(--font-sans);
  }

  .paper-hero-title {
    font-family: var(--font-serif);
    font-size: clamp(2.6rem, 6vw, 4.8rem);
    line-height: 0.94;
    letter-spacing: -0.035em;
    color: var(--ink);
    margin-bottom: 12px;
    max-width: 12ch;
    text-wrap: balance;
  }

  .paper-byline {
    font-family: var(--font-serif);
    font-size: 1rem;
    line-height: 1.7;
    color: var(--ink-mid);
    margin-bottom: 12px;
    max-width: var(--content-max);
  }

  .paper-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 14px;
    align-items: center;
    font-family: var(--font-sans);
    color: var(--ink-muted);
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }

  .paper-meta-id {
    font-family: var(--font-mono);
    letter-spacing: 0.08em;
    text-transform: none;
  }

  /* === Responsive === */
  @media (max-width: 640px) {
    .sidebar {
      position: absolute;
      height: 100%;
      z-index: 100;
    }

    .sidebar.collapsed {
      width: 0;
      min-width: 0;
      border-right: none;
    }

    .paper-hero-title {
      max-width: none;
      font-size: clamp(2.1rem, 12vw, 3.2rem);
    }
  }
`;

// SVG icons (inline, no external deps)
const ICONS = {
  graph: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="4" cy="4" r="2"/><circle cx="12" cy="4" r="2"/><circle cx="8" cy="12" r="2"/><line x1="6" y1="4" x2="10" y2="4"/><line x1="4.8" y1="5.8" x2="7.2" y2="10.2"/><line x1="11.2" y1="5.8" x2="8.8" y2="10.2"/></svg>`,
  library: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="4" height="12" rx="1"/><rect x="7" y="2" width="4" height="12" rx="1"/><rect x="12" y="2" width="2" height="12" rx="1"/></svg>`,
  chevronLeft: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="10 4 6 8 10 12"/></svg>`,
  chevronRight: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 4 10 8 6 12"/></svg>`,
  search: `<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="4"/><line x1="9.5" y1="9.5" x2="12.5" y2="12.5"/></svg>`,
  paper: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="1" width="10" height="14" rx="1"/><line x1="5.5" y1="5" x2="10.5" y2="5"/><line x1="5.5" y1="7.5" x2="10.5" y2="7.5"/><line x1="5.5" y1="10" x2="8.5" y2="10"/></svg>`,
};

function sidebarHtml(papers, activePath, activeSlug) {
  const navItems = [
    { href: '/', label: 'Knowledge Graph', icon: ICONS.graph, active: activePath === '/' },
    { href: '/library', label: 'All Papers', icon: ICONS.library, active: activePath === '/library' },
  ];

  const navHtml = navItems.map(item => `
    <a href="${item.href}" class="sidebar-nav-item${item.active ? ' active' : ''}">
      ${item.icon}
      <span>${escapeHtml(item.label)}</span>
    </a>
  `).join('');

  const papersHtml = papers.length === 0
    ? `<div class="empty-state"><p>No papers yet</p></div>`
    : papers.map(p => {
        const dotColor = STATUS_COLORS[p.status] || '#94a3b8';
        const isActive = p.id === activeSlug;
        const shortTitle = p.title.length > 32 ? p.title.slice(0, 30) + '…' : p.title;
        return `
          <a href="/paper/${escapeHtml(p.id)}" class="sidebar-paper-item${isActive ? ' active' : ''}" title="${escapeHtml(p.title)}">
            <span class="paper-status-dot" style="background:${dotColor}"></span>
            <span class="sidebar-paper-title">${escapeHtml(shortTitle)}</span>
          </a>
        `;
      }).join('');

  return `
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-header">
        <a href="/" class="sidebar-brand">
          <div class="sidebar-brand-icon">P</div>
          <span class="sidebar-brand-text">Paper Tutor</span>
        </a>
        <button class="sidebar-toggle" id="sidebar-toggle" aria-label="Toggle sidebar">
          <span id="toggle-icon">${ICONS.chevronLeft}</span>
        </button>
      </div>
      <nav class="sidebar-nav">
        ${navHtml}
      </nav>
      <div class="sidebar-papers">
        <div class="sidebar-section-label">Papers</div>
        ${papersHtml}
      </div>
    </aside>
  `;
}

const SIDEBAR_TOGGLE_SCRIPT = `
<script>
(function() {
  var sidebar = document.getElementById('sidebar');
  var btn = document.getElementById('sidebar-toggle');
  var icon = document.getElementById('toggle-icon');
  var chevL = ${JSON.stringify(ICONS.chevronLeft)};
  var chevR = ${JSON.stringify(ICONS.chevronRight)};
  var COLLAPSED = 'collapsed';
  var KEY = 'sidebar-collapsed';

  if (localStorage.getItem(KEY) === '1') {
    sidebar.classList.add(COLLAPSED);
    icon.innerHTML = chevR;
  }

  btn.addEventListener('click', function() {
    var isCollapsed = sidebar.classList.toggle(COLLAPSED);
    icon.innerHTML = isCollapsed ? chevR : chevL;
    localStorage.setItem(KEY, isCollapsed ? '1' : '0');
  });
})();
</script>`;

const TABS_SCRIPT = `
<script>
(function() {
  var buttons = document.querySelectorAll('.tab-btn');
  var panels = document.querySelectorAll('.tab-panel');
  var KEY = 'paper-tab';
  var saved = localStorage.getItem(KEY);

  function activate(id) {
    buttons.forEach(function(b) { b.classList.toggle('active', b.dataset.tab === id); });
    panels.forEach(function(p) { p.classList.toggle('active', p.id === 'tab-' + id); });
    localStorage.setItem(KEY, id);
  }

  buttons.forEach(function(b) {
    b.addEventListener('click', function() { activate(b.dataset.tab); });
  });

  // Restore or default to first
  var firstId = buttons[0] && buttons[0].dataset.tab;
  if (saved && document.getElementById('tab-' + saved)) {
    activate(saved);
  } else if (firstId) {
    activate(firstId);
  }
})();
</script>`;

async function loadSidebarPapers(rootPath) {
  try {
    return await loadAllMetadata(rootPath);
  } catch {
    return [];
  }
}

async function pageShell(rootPath, opts) {
  const { title, topbarContent, tabsHtml, bodyHtml, headExtra = '', activePath = '/', activeSlug = null, fullWidth = false } = opts;
  const papers = await loadSidebarPapers(rootPath);
  const sidebar = sidebarHtml(papers, activePath, activeSlug);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} — Paper Tutor</title>
  <style>${DESIGN_CSS}</style>
  ${headExtra}
</head>
<body>
<div class="shell">
  ${sidebar}
  <div class="main">
    <div class="topbar">
      ${topbarContent}
    </div>
    ${tabsHtml || ''}
    <div class="content-scroll">
      <div class="content-inner${fullWidth ? ' full-width' : ''}">
        ${bodyHtml}
      </div>
    </div>
  </div>
</div>
${SIDEBAR_TOGGLE_SCRIPT}
</body>
</html>`;
}

// ─── Graph View ────────────────────────────────────────────────────────────────

export async function renderGraphView(rootPath) {
  const { nodes, edges } = await loadGraph(rootPath);
  const graphJson = safeJsonForScript({ nodes: nodes.nodes, edges: edges.edges });

  // Collect all unique tags and concepts for filter controls
  const allTags = [...new Set(nodes.nodes.flatMap(n => n.tags))].sort();
  const allConcepts = [...new Set(nodes.nodes.flatMap(n => n.concepts))].sort();

  const statusFilterBtns = Object.entries(STATUS_COLORS).map(([status, color]) =>
    `<button class="filter-btn" data-filter-type="status" data-filter-value="${escapeHtml(status)}"
      style="--dot:${color}">
      <span class="filter-dot" style="background:${color}"></span>${escapeHtml(STATUS_LABELS[status] || status)}
    </button>`
  ).join('');

  const tagFilterBtns = allTags.map(tag =>
    `<button class="filter-btn" data-filter-type="tag" data-filter-value="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`
  ).join('');

  const conceptFilterBtns = allConcepts.map(c =>
    `<button class="filter-btn" data-filter-type="concept" data-filter-value="${escapeHtml(c)}">${escapeHtml(c)}</button>`
  ).join('');

  const nodeRows = nodes.nodes.map(node =>
    `<tr>
      <td><a href="/paper/${escapeHtml(node.id)}">${escapeHtml(node.title)}</a></td>
      <td><span class="status-badge" style="background:${STATUS_COLORS[node.status]}22;color:${STATUS_COLORS[node.status]}">${escapeHtml(STATUS_LABELS[node.status] || node.status)}</span></td>
      <td>${escapeHtml(String(node.year))}</td>
      <td>${node.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</td>
    </tr>`
  ).join('');

  const edgeRows = edges.edges.map(edge =>
    `<tr>
      <td><a href="/paper/${escapeHtml(edge.source)}">${escapeHtml(edge.source)}</a></td>
      <td><a href="/paper/${escapeHtml(edge.target)}">${escapeHtml(edge.target)}</a></td>
      <td><span class="tag">${escapeHtml(edge.type)}</span></td>
      <td class="muted">${escapeHtml(edge.label || edge.provenance.rule)}</td>
    </tr>`
  ).join('');

  const LINEAGE_EDGE_TYPES = ['builds_on', 'improves', 'contradicts', 'custom'];
  const CONCEPT_EDGE_TYPES = ['shares_concept', 'same_author'];

  const d3Script = `
<script>
(function() {
  var data = JSON.parse(${safeJsonForScript(graphJson)});
  var container = document.getElementById('graph-container');
  if (!data.nodes.length) {
    container.innerHTML = '<div class="empty-state"><svg width="32" height="32" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.3"><circle cx="4" cy="4" r="2"/><circle cx="12" cy="4" r="2"/><circle cx="8" cy="12" r="2"/><line x1="6" y1="4" x2="10" y2="4"/><line x1="4.8" y1="5.8" x2="7.2" y2="10.2"/><line x1="11.2" y1="5.8" x2="8.8" y2="10.2"/></svg><p>No papers yet — run <code>ingest --confirm</code> then <code>apply-graph --confirm</code></p></div>';
    return;
  }

  var statusColors = ${safeJsonForScript(STATUS_COLORS)};
  var edgeStyles = ${safeJsonForScript(EDGE_STYLES)};
  var LINEAGE_TYPES = ${safeJsonForScript(LINEAGE_EDGE_TYPES)};
  var CONCEPT_TYPES = ${safeJsonForScript(CONCEPT_EDGE_TYPES)};

  // State
  var activeFilters = { status: null, tag: null, concept: null };
  var clusterMode = 'all'; // 'all' | 'lineage' | 'concept'

  var width = container.clientWidth;
  var height = container.clientHeight;

  var tooltip = document.createElement('div');
  tooltip.className = 'graph-tooltip';
  container.appendChild(tooltip);

  var svg = d3.select('#graph-container').append('svg').attr('viewBox', [0, 0, width, height]);
  svg.append('rect').attr('width', width).attr('height', height).attr('fill', '#FFFFFF');

  var defs = svg.append('defs');
  defs.append('marker').attr('id', 'arrow').attr('viewBox', '0 0 10 10').attr('refX', 20).attr('refY', 5)
    .attr('markerWidth', 5).attr('markerHeight', 5).attr('orient', 'auto-start-reverse')
    .append('path').attr('d', 'M 0 0 L 10 5 L 0 10 z').attr('fill', '#A8A29E');

  var g = svg.append('g');
  var zoom = d3.zoom().scaleExtent([0.15, 4]).on('zoom', function(event) { g.attr('transform', event.transform); });
  svg.call(zoom);

  // Build full link set once
  var nodeMap = {};
  data.nodes.forEach(function(n) { nodeMap[n.id] = n; });
  var allLinks = data.edges
    .filter(function(e) { return nodeMap[e.source] && nodeMap[e.target]; })
    .map(function(e) { return { source: e.source, target: e.target, type: e.type, label: e.label || '' }; });

  // Simulation (shared, reheated on filter change)
  var sim = d3.forceSimulation()
    .force('charge', d3.forceManyBody().strength(-320))
    .force('collision', d3.forceCollide().radius(32));

  var linkSel = g.append('g').attr('class', 'links');
  var nodeSel = g.append('g').attr('class', 'nodes');

  function visibleNodes() {
    return data.nodes.filter(function(n) {
      if (activeFilters.status && n.status !== activeFilters.status) return false;
      if (activeFilters.tag && !n.tags.includes(activeFilters.tag)) return false;
      if (activeFilters.concept && !n.concepts.includes(activeFilters.concept)) return false;
      return true;
    });
  }

  function visibleLinks(vNodes) {
    var vIds = new Set(vNodes.map(function(n) { return n.id; }));
    return allLinks.filter(function(l) {
      var sid = typeof l.source === 'object' ? l.source.id : l.source;
      var tid = typeof l.target === 'object' ? l.target.id : l.target;
      if (!vIds.has(sid) || !vIds.has(tid)) return false;
      if (clusterMode === 'lineage') return LINEAGE_TYPES.includes(l.type);
      if (clusterMode === 'concept') return CONCEPT_TYPES.includes(l.type);
      return true;
    });
  }

  function updateCountBadge(vNodes, vLinks) {
    var badge = document.getElementById('graph-count-badge');
    if (badge) badge.textContent = vNodes.length + ' paper' + (vNodes.length !== 1 ? 's' : '') + ', ' + vLinks.length + ' edge' + (vLinks.length !== 1 ? 's' : '');
  }

  function redraw() {
    var vNodes = visibleNodes();
    var vLinks = visibleLinks(vNodes);
    updateCountBadge(vNodes, vLinks);

    // Links
    var ldata = linkSel.selectAll('line').data(vLinks, function(d) {
      var sid = typeof d.source === 'object' ? d.source.id : d.source;
      var tid = typeof d.target === 'object' ? d.target.id : d.target;
      return sid + '|' + tid + '|' + d.type;
    });
    ldata.exit().remove();
    var lenter = ldata.enter().append('line')
      .attr('stroke-width', 1.5)
      .attr('stroke-opacity', 0.7)
      .attr('marker-end', 'url(#arrow)')
      .style('cursor', 'default');

    var lmerge = lenter.merge(ldata)
      .attr('stroke', function(d) { return (edgeStyles[d.type] || edgeStyles.custom).color; })
      .attr('stroke-dasharray', function(d) { return (edgeStyles[d.type] || edgeStyles.custom).dash; });

    lmerge.on('mouseover', function(event, d) {
      tooltip.style.opacity = '1';
      tooltip.innerHTML = '<span style="color:#A8A29E">' + d.type + '</span>' + (d.label ? '<br>' + d.label : '');
    }).on('mousemove', function(event) {
      var rect = container.getBoundingClientRect();
      tooltip.style.left = (event.clientX - rect.left + 14) + 'px';
      tooltip.style.top = (event.clientY - rect.top - 8) + 'px';
    }).on('mouseout', function() { tooltip.style.opacity = '0'; });

    // Nodes
    var ndata = nodeSel.selectAll('g.node').data(vNodes, function(d) { return d.id; });
    ndata.exit().remove();
    var nenter = ndata.enter().append('g').attr('class', 'node').style('cursor', 'pointer')
      .call(d3.drag().on('start', dragStart).on('drag', dragging).on('end', dragEnd));

    nenter.append('circle').attr('r', 16).attr('fill-opacity', 0.18).attr('stroke-width', 2);
    nenter.append('text').attr('dx', 20).attr('dy', 4).attr('font-size', '11px')
      .attr('font-family', 'ui-sans-serif, system-ui, -apple-system, sans-serif').attr('fill', '#44403C');

    var nmerge = nenter.merge(ndata);
    nmerge.select('circle')
      .attr('fill', function(d) { return statusColors[d.status] || '#94a3b8'; })
      .attr('stroke', function(d) { return statusColors[d.status] || '#94a3b8'; });
    nmerge.select('text')
      .text(function(d) { return d.title.length > 22 ? d.title.slice(0, 20) + '…' : d.title; });

    nmerge.on('mouseover', function(event, d) {
      tooltip.style.opacity = '1';
      tooltip.innerHTML =
        '<strong style="color:#E7E5E4">' + d.title + '</strong><br>' +
        '<span style="color:#A8A29E">Status:</span> ' + (d.status || '') + ' &nbsp; ' +
        '<span style="color:#A8A29E">Year:</span> ' + (d.year || '') +
        (d.concepts && d.concepts.length ? '<br><span style="color:#A8A29E">Concepts:</span> ' + d.concepts.join(', ') : '') +
        (d.tags && d.tags.length ? '<br><span style="color:#A8A29E">Tags:</span> ' + d.tags.join(', ') : '');
    }).on('mousemove', function(event) {
      var rect = container.getBoundingClientRect();
      tooltip.style.left = (event.clientX - rect.left + 14) + 'px';
      tooltip.style.top = (event.clientY - rect.top - 8) + 'px';
    }).on('mouseout', function() {
      tooltip.style.opacity = '0';
    }).on('click', function(event, d) {
      window.location.href = '/paper/' + encodeURIComponent(d.id);
    });

    // Restart simulation with new data
    sim.nodes(vNodes);
    sim.force('link', d3.forceLink(vLinks).id(function(d) { return d.id; }).distance(140));
    sim.force('center', d3.forceCenter(width / 2, height / 2));
    sim.alpha(0.4).restart();

    sim.on('tick', function() {
      lmerge
        .attr('x1', function(d) { return d.source.x; }).attr('y1', function(d) { return d.source.y; })
        .attr('x2', function(d) { return d.target.x; }).attr('y2', function(d) { return d.target.y; });
      nmerge.attr('transform', function(d) { return 'translate(' + d.x + ',' + d.y + ')'; });
    });
  }

  function dragStart(event, d) { if (!event.active) sim.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; }
  function dragging(event, d) { d.fx = event.x; d.fy = event.y; }
  function dragEnd(event, d) { if (!event.active) sim.alphaTarget(0); d.fx = null; d.fy = null; }

  // Filter button wiring
  document.querySelectorAll('.filter-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var type = btn.dataset.filterType;
      var val = btn.dataset.filterValue;
      // Toggle: clicking active filter clears it
      if (activeFilters[type] === val) {
        activeFilters[type] = null;
        btn.classList.remove('active');
      } else {
        // Clear other buttons of same type
        document.querySelectorAll('.filter-btn[data-filter-type="' + type + '"]').forEach(function(b) { b.classList.remove('active'); });
        activeFilters[type] = val;
        btn.classList.add('active');
      }
      redraw();
    });
  });

  // Cluster toggle wiring
  document.querySelectorAll('.cluster-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      clusterMode = btn.dataset.cluster;
      document.querySelectorAll('.cluster-btn').forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      redraw();
    });
  });

  // Clear all filters
  document.getElementById('clear-filters').addEventListener('click', function() {
    activeFilters = { status: null, tag: null, concept: null };
    document.querySelectorAll('.filter-btn').forEach(function(b) { b.classList.remove('active'); });
    redraw();
  });

  // Initial draw
  redraw();
})();
</script>`;

  const emptyGraph = nodes.nodes.length === 0;

  const filterPanel = `
    <div class="filter-panel" id="filter-panel">
      <div class="filter-row">
        <span class="filter-label">Cluster</span>
        <div class="filter-group">
          <button class="cluster-btn active" data-cluster="all">All edges</button>
          <button class="cluster-btn" data-cluster="lineage">Lineage</button>
          <button class="cluster-btn" data-cluster="concept">Concepts</button>
        </div>
        <button id="clear-filters" class="clear-btn">Clear filters</button>
      </div>
      ${Object.keys(STATUS_COLORS).length > 0 ? `
      <div class="filter-row">
        <span class="filter-label">Status</span>
        <div class="filter-group">${statusFilterBtns}</div>
      </div>` : ''}
      ${allTags.length > 0 ? `
      <div class="filter-row">
        <span class="filter-label">Tags</span>
        <div class="filter-group">${tagFilterBtns}</div>
      </div>` : ''}
      ${allConcepts.length > 0 ? `
      <div class="filter-row">
        <span class="filter-label">Concepts</span>
        <div class="filter-group">${conceptFilterBtns}</div>
      </div>` : ''}
    </div>
  `;

  const bodyHtml = `
    ${filterPanel}
    <div id="graph-container" style="margin-top:10px"></div>
    ${d3Script}
    ${!emptyGraph ? `
    <details style="margin-top:20px">
      <summary style="cursor:pointer;color:var(--ink-muted);font-size:12px;padding:6px 0;font-family:var(--font-sans);letter-spacing:0.03em">Data tables — ${nodes.nodes.length} nodes, ${edges.edges.length} edges</summary>
      <div style="margin-top:16px">
        <div class="section-heading">Nodes</div>
        <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;margin-bottom:20px">
          <table class="lib-table">
            <thead><tr><th>Paper</th><th>Status</th><th>Year</th><th>Tags</th></tr></thead>
            <tbody>${nodeRows}</tbody>
          </table>
        </div>
        <div class="section-heading">Edges</div>
        <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius);overflow:hidden">
          <table class="lib-table">
            <thead><tr><th>Source</th><th>Target</th><th>Type</th><th>Label</th></tr></thead>
            <tbody>${edgeRows}</tbody>
          </table>
        </div>
      </div>
    </details>` : ''}
  `;

  return pageShell(rootPath, {
    title: 'Knowledge Graph',
    topbarContent: `<div class="topbar-title">Knowledge Graph</div><span class="muted" id="graph-count-badge">${nodes.nodes.length} paper${nodes.nodes.length !== 1 ? 's' : ''}, ${edges.edges.length} edge${edges.edges.length !== 1 ? 's' : ''}</span>`,
    bodyHtml,
    headExtra: `<script src="https://cdn.jsdelivr.net/npm/d3@7/dist/d3.min.js"></script>`,
    activePath: '/',
    fullWidth: true,
  });
}

// ─── Library View ──────────────────────────────────────────────────────────────

export async function renderLibraryView(rootPath) {
  const papers = await loadAllMetadata(rootPath);

  const rows = papers.map(paper => {
    const searchText = [paper.title, String(paper.year), paper.status, ...paper.tags, ...paper.concepts].join(' ').toLowerCase();
    const dotColor = STATUS_COLORS[paper.status] || '#94a3b8';
    return `<tr data-search="${escapeHtml(searchText)}">
      <td>
        <div style="display:flex;align-items:center;gap:8px">
          <span class="paper-status-dot" style="background:${dotColor};flex-shrink:0"></span>
          <a href="/paper/${escapeHtml(paper.id)}">${escapeHtml(paper.title)}</a>
        </div>
      </td>
      <td style="color:var(--ink-muted)">${escapeHtml(String(paper.year))}</td>
      <td><span class="status-badge" style="background:${dotColor}22;color:${dotColor}">${escapeHtml(STATUS_LABELS[paper.status] || paper.status)}</span></td>
      <td>${paper.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</td>
      <td class="muted" style="white-space:nowrap">${escapeHtml(paper.last_chat || '')}</td>
    </tr>`;
  }).join('');

  const filterScript = `
<script>
document.getElementById('library-search').addEventListener('input', function(e) {
  var q = e.target.value.toLowerCase();
  document.querySelectorAll('#library-table tbody tr').forEach(function(row) {
    row.style.display = (row.dataset.search || '').includes(q) ? '' : 'none';
  });
});
</script>`;

  const bodyHtml = `
    <div class="search-wrap">
      <span class="search-icon">${ICONS.search}</span>
      <input type="text" id="library-search" class="search-input" placeholder="Filter by title, tags, concepts, status…" autocomplete="off">
    </div>
    <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius);overflow:hidden">
      <table class="lib-table" id="library-table">
        <thead>
          <tr>
            <th>Paper</th>
            <th>Year</th>
            <th>Status</th>
            <th>Tags</th>
            <th>Last Activity</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      ${papers.length === 0 ? `<div class="empty-state"><p>No papers ingested yet.</p><p>Run <code>ingest --confirm</code> to add your first paper.</p></div>` : ''}
    </div>
    ${filterScript}
  `;

  return pageShell(rootPath, {
    title: 'Library',
    topbarContent: `<div class="topbar-title">All Papers</div><span class="muted">${papers.length} paper${papers.length !== 1 ? 's' : ''}</span>`,
    bodyHtml,
    activePath: '/library',
    fullWidth: true,
  });
}

// ─── Paper View ────────────────────────────────────────────────────────────────

function linkedEdgesForSlug(edges, slug) {
  return edges.edges.filter(edge => edge.source === slug || edge.target === slug);
}

export async function renderPaperView(rootPath, slug) {
  const metadata = await readJsonFile(path.join(rootPath, 'papers', slug, 'metadata.json'), validateMetadata);
  const files = paperPaths(rootPath, slug);
  const chat = await readJsonFile(files.chatHistory);
  const understanding = await readOptional(files.understanding, '');
  const article = await readOptional(files.article, '');
  const promo = await readOptional(files.promo, '');
  const diagrams = await readOptional(files.diagramSpecs, '');
  const modelCode = await readOptional(files.modelPy, '');
  const trainCode = await readOptional(files.trainPy, '');
  const graph = await loadGraph(rootPath);
  const connectedEdges = linkedEdgesForSlug(graph.edges, slug);

  const dotColor = STATUS_COLORS[metadata.status] || '#94a3b8';
  const statusLabel = STATUS_LABELS[metadata.status] || metadata.status;

  // Top-bar breadcrumb + status
  const topbarContent = `
    <div class="breadcrumb">
      <a href="/library">Library</a>
      <span>›</span>
      <span style="color:var(--ink);font-family:var(--font-mono)">${escapeHtml(metadata.id)}</span>
    </div>
    <span class="status-badge" style="background:${dotColor}22;color:${dotColor}">${escapeHtml(statusLabel)}</span>
  `;

  // Tabs definition
  const tabDefs = [
    { id: 'overview', label: 'Overview' },
    { id: 'understanding', label: 'Understanding', show: !!understanding },
    { id: 'article', label: 'Article', show: !!article },
    { id: 'code', label: 'Code', show: !!(modelCode || trainCode || diagrams) },
    { id: 'connections', label: `Connections (${connectedEdges.length})` },
    { id: 'chat', label: `Chat (${chat.messages?.length || 0})` },
  ].filter(t => t.show !== false);

  const tabsHtml = `
    <div class="tabs">
      ${tabDefs.map(t => `<button class="tab-btn" data-tab="${t.id}">${escapeHtml(t.label)}</button>`).join('')}
    </div>
  `;

  // Overview tab
  const overviewHtml = `
    <div class="card">
      <div class="card-title">Metadata</div>
      <div class="meta-grid">
        <span class="meta-label">Title</span><span class="meta-value">${escapeHtml(metadata.title)}</span>
        <span class="meta-label">Authors</span><span class="meta-value">${escapeHtml(metadata.authors.join(', '))}</span>
        <span class="meta-label">Year</span><span class="meta-value">${escapeHtml(String(metadata.year))}</span>
        ${metadata.venue ? `<span class="meta-label">Venue</span><span class="meta-value">${escapeHtml(metadata.venue)}</span>` : ''}
        ${metadata.arxiv ? `<span class="meta-label">arXiv</span><span class="meta-value">${escapeHtml(metadata.arxiv)}</span>` : ''}
        <span class="meta-label">Status</span><span class="meta-value"><span class="status-badge" style="background:${dotColor}22;color:${dotColor}">${escapeHtml(statusLabel)}</span></span>
        <span class="meta-label">ID</span><span class="meta-value" style="font-family:var(--font-mono);font-size:13px">${escapeHtml(metadata.id)}</span>
      </div>
    </div>
    ${metadata.concepts.length > 0 ? `
    <div class="card">
      <div class="card-title">Concepts</div>
      <div>${metadata.concepts.map(c => `<span class="tag">${escapeHtml(c)}</span>`).join('')}</div>
    </div>` : ''}
    ${metadata.tags.length > 0 ? `
    <div class="card">
      <div class="card-title">Tags</div>
      <div>${metadata.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>
    </div>` : ''}
    ${connectedEdges.length > 0 ? `
    <div class="card">
      <div class="card-title">Connections (${connectedEdges.length})</div>
      ${connectedEdges.slice(0, 3).map(edge => {
        const other = edge.source === slug ? edge.target : edge.source;
        const dir = edge.source === slug ? '→' : '←';
        return `<div class="connection-item">${dir} <a href="/paper/${escapeHtml(other)}" style="color:var(--accent-hover);text-decoration:none;font-weight:600">${escapeHtml(other)}</a> <span class="connection-type">${escapeHtml(edge.type)}</span>${edge.label ? `<span class="muted">${escapeHtml(edge.label)}</span>` : ''}</div>`;
      }).join('')}
      ${connectedEdges.length > 3 ? `<div class="muted" style="margin-top:6px">+${connectedEdges.length - 3} more in Connections tab</div>` : ''}
    </div>` : ''}
  `;

  // Understanding tab (prose reading view)
  const understandingHtml = understanding
    ? `<div class="prose" id="understanding-prose" data-markdown>${escapeHtml(understanding)}</div>`
    : `<div class="empty-state"><p>No understanding notes yet.</p></div>`;

  // Article tab — handle [IMAGE: ...] before markdown render
  const articleHtml = article
    ? `<div class="prose" id="article-prose" data-markdown-images>${escapeHtml(article)}</div>
       ${promo ? `
       <div style="margin-top:40px;padding-top:24px;border-top:1px solid var(--border)">
         <div class="section-heading">Promotional Post</div>
         <div class="prose" data-markdown>${escapeHtml(promo)}</div>
       </div>` : ''}`
    : `<div class="empty-state"><p>No article draft yet. Run <code>generate-blog --confirm</code> to create one.</p></div>`;

  // Code tab
  const codeHtml = `
    ${diagrams ? `
    <div style="margin-bottom:24px">
      <div class="section-heading">Diagram Specs</div>
      <pre class="code-block">${escapeHtml(diagrams)}</pre>
    </div>` : ''}
    ${modelCode ? `
    <div style="margin-bottom:24px">
      <div class="section-heading">model.py</div>
      <pre class="code-block">${escapeHtml(modelCode)}</pre>
    </div>` : ''}
    ${trainCode ? `
    <div>
      <div class="section-heading">train.py</div>
      <pre class="code-block">${escapeHtml(trainCode)}</pre>
    </div>` : ''}
    ${!diagrams && !modelCode && !trainCode ? '<div class="empty-state"><p>No code files yet.</p></div>' : ''}
  `;

  // Connections tab
  const connectionsHtml = connectedEdges.length === 0
    ? `<div class="empty-state"><p>No connections yet.</p><p>Run <code>apply-graph --confirm</code> to derive connections from metadata.</p></div>`
    : connectedEdges.map(edge => {
        const isSource = edge.source === slug;
        const other = isSource ? edge.target : edge.source;
        const dir = isSource ? '→' : '←';
        return `<div class="connection-item">
          <span style="color:var(--ink-faint);font-size:16px">${dir}</span>
          <a href="/paper/${escapeHtml(other)}" style="color:var(--accent-hover);text-decoration:none;font-weight:600">${escapeHtml(other)}</a>
          <span class="connection-type">${escapeHtml(edge.type)}</span>
          ${edge.label ? `<span class="muted">${escapeHtml(edge.label)}</span>` : `<span class="muted">${escapeHtml(edge.provenance?.rule || '')}</span>`}
        </div>`;
      }).join('');

  // Chat tab — show last 10 messages
  const recentMessages = (chat.messages || []).slice(-10);
  const chatHtml = recentMessages.length === 0
    ? `<div class="empty-state"><p>No chat history yet.</p></div>`
    : `
    ${(chat.messages?.length || 0) > 10 ? `<div class="muted" style="margin-bottom:12px">Showing last 10 of ${chat.messages.length} messages</div>` : ''}
    ${recentMessages.map(msg => `
      <div class="chat-msg">
        <div class="chat-role">${escapeHtml(msg.role || 'unknown')}</div>
        <div class="chat-content">${escapeHtml(typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content))}</div>
      </div>
    `).join('')}
  `;

  const paperHeroMeta = [
    metadata.venue,
    String(metadata.year),
    metadata.arxiv ? `arXiv ${metadata.arxiv}` : '',
    metadata.id
  ].filter(Boolean);

  const bodyHtml = `
    <header class="paper-hero">
      <div class="paper-kicker">Paper</div>
      <h1 class="paper-hero-title">${escapeHtml(metadata.title)}</h1>
      <p class="paper-byline">${escapeHtml(metadata.authors.join(', '))}</p>
      <div class="paper-meta">
        ${paperHeroMeta.map(item => {
          const className = item === metadata.id ? 'paper-meta-id' : '';
          return `<span class="${className}">${escapeHtml(item)}</span>`;
        }).join('')}
      </div>
    </header>
    <div id="tab-overview" class="tab-panel">${overviewHtml}</div>
    <div id="tab-understanding" class="tab-panel">${understandingHtml}</div>
    <div id="tab-article" class="tab-panel">${articleHtml}</div>
    <div id="tab-code" class="tab-panel">${codeHtml}</div>
    <div id="tab-connections" class="tab-panel">${connectionsHtml}</div>
    <div id="tab-chat" class="tab-panel">${chatHtml}</div>
    ${TABS_SCRIPT}
    <script>
    (function() {
      // Render markdown in prose sections
      if (typeof marked === 'undefined') return;
      var renderer = new marked.Renderer();
      marked.setOptions({ breaks: false, gfm: true });

      document.querySelectorAll('[data-markdown]').forEach(function(el) {
        el.innerHTML = marked.parse(el.textContent);
      });

      document.querySelectorAll('[data-markdown-images]').forEach(function(el) {
        var raw = el.textContent;
        // Replace [IMAGE: ...] with placeholder divs before markdown parsing
        raw = raw.replace(/\\[IMAGE:\\s*([^\\]]+)\\]/g, function(_, desc) {
          return '\\n\\n<div class="image-placeholder">&#128208; Diagram: ' + desc.trim() + '</div>\\n\\n';
        });
        el.innerHTML = marked.parse(raw);
      });
    })();
    </script>
  `;

  const result = await pageShell(rootPath, {
    title: metadata.title,
    topbarContent,
    tabsHtml,
    bodyHtml,
    headExtra: `<script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>`,
    activePath: `/paper/${slug}`,
    activeSlug: slug,
  });

  return result;
}
