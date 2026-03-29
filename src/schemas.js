import { EDGE_TYPES, SCHEMA_VERSION, UNDERSTANDING_SECTIONS } from './constants.js';
import { isValidStatus } from './lifecycle.js';

function assertObject(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} must be an object`);
  }
}

function assertString(value, label) {
  if (typeof value !== 'string') {
    throw new Error(`${label} must be a string`);
  }
}

function assertBoolean(value, label) {
  if (typeof value !== 'boolean') {
    throw new Error(`${label} must be a boolean`);
  }
}

function assertInteger(value, label) {
  if (!Number.isInteger(value)) {
    throw new Error(`${label} must be an integer`);
  }
}

function assertStringArray(value, label) {
  if (!Array.isArray(value)) {
    throw new Error(`${label} must be an array`);
  }

  for (let index = 0; index < value.length; index += 1) {
    if (typeof value[index] !== 'string') {
      throw new Error(`${label}[${index}] must be a string`);
    }
  }
}

function assertDateString(value, label) {
  assertString(value, label);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`${label} must be YYYY-MM-DD`);
  }
}

function assertNoExtraKeys(value, allowed, label) {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) {
      throw new Error(`${label} has unknown key: ${key}`);
    }
  }
}

export function validateMetadata(value) {
  assertObject(value, 'metadata');
  const allowed = [
    'schema_version',
    'id',
    'title',
    'authors',
    'year',
    'venue',
    'arxiv',
    'status',
    'tags',
    'concepts',
    'lineage',
    'custom_annotations',
    'created',
    'last_chat'
  ];
  assertNoExtraKeys(value, allowed, 'metadata');

  if (value.schema_version !== SCHEMA_VERSION) {
    throw new Error(`metadata.schema_version must be ${SCHEMA_VERSION}`);
  }

  assertString(value.id, 'metadata.id');
  assertString(value.title, 'metadata.title');
  assertStringArray(value.authors, 'metadata.authors');
  assertInteger(value.year, 'metadata.year');
  assertString(value.venue, 'metadata.venue');
  assertString(value.arxiv, 'metadata.arxiv');
  assertString(value.status, 'metadata.status');

  if (!isValidStatus(value.status)) {
    throw new Error(`metadata.status is invalid: ${value.status}`);
  }

  assertStringArray(value.tags, 'metadata.tags');
  assertStringArray(value.concepts, 'metadata.concepts');

  assertObject(value.lineage, 'metadata.lineage');
  assertNoExtraKeys(value.lineage, ['builds_on', 'inspired'], 'metadata.lineage');
  assertStringArray(value.lineage.builds_on, 'metadata.lineage.builds_on');
  assertStringArray(value.lineage.inspired, 'metadata.lineage.inspired');

  assertStringArray(value.custom_annotations, 'metadata.custom_annotations');
  assertDateString(value.created, 'metadata.created');
  assertDateString(value.last_chat, 'metadata.last_chat');

  return value;
}

export function validateChatHistory(value) {
  assertObject(value, 'chat_history');
  assertNoExtraKeys(value, ['schema_version', 'paper_id', 'messages'], 'chat_history');

  if (value.schema_version !== SCHEMA_VERSION) {
    throw new Error(`chat_history.schema_version must be ${SCHEMA_VERSION}`);
  }

  assertString(value.paper_id, 'chat_history.paper_id');

  if (!Array.isArray(value.messages)) {
    throw new Error('chat_history.messages must be an array');
  }

  for (let i = 0; i < value.messages.length; i += 1) {
    const message = value.messages[i];
    assertObject(message, `chat_history.messages[${i}]`);
    assertNoExtraKeys(message, ['id', 'role', 'content', 'created_at'], `chat_history.messages[${i}]`);
    assertString(message.id, `chat_history.messages[${i}].id`);
    assertString(message.role, `chat_history.messages[${i}].role`);
    if (!['system', 'user', 'assistant'].includes(message.role)) {
      throw new Error(`chat_history.messages[${i}].role is invalid: ${message.role}`);
    }
    assertString(message.content, `chat_history.messages[${i}].content`);
    assertString(message.created_at, `chat_history.messages[${i}].created_at`);
  }

  return value;
}

export function validateGraphNodesFile(value) {
  assertObject(value, 'graph_nodes');
  assertNoExtraKeys(value, ['schema_version', 'generated_by', 'nodes'], 'graph_nodes');

  if (value.schema_version !== SCHEMA_VERSION) {
    throw new Error(`graph_nodes.schema_version must be ${SCHEMA_VERSION}`);
  }

  assertString(value.generated_by, 'graph_nodes.generated_by');

  if (!Array.isArray(value.nodes)) {
    throw new Error('graph_nodes.nodes must be an array');
  }

  for (let i = 0; i < value.nodes.length; i += 1) {
    const node = value.nodes[i];
    assertObject(node, `graph_nodes.nodes[${i}]`);
    assertNoExtraKeys(node, ['id', 'title', 'year', 'status', 'tags', 'concepts', 'last_chat'], `graph_nodes.nodes[${i}]`);
    assertString(node.id, `graph_nodes.nodes[${i}].id`);
    assertString(node.title, `graph_nodes.nodes[${i}].title`);
    assertInteger(node.year, `graph_nodes.nodes[${i}].year`);
    assertString(node.status, `graph_nodes.nodes[${i}].status`);

    if (!isValidStatus(node.status)) {
      throw new Error(`graph_nodes.nodes[${i}].status invalid: ${node.status}`);
    }

    assertStringArray(node.tags, `graph_nodes.nodes[${i}].tags`);
    assertStringArray(node.concepts, `graph_nodes.nodes[${i}].concepts`);
    assertDateString(node.last_chat, `graph_nodes.nodes[${i}].last_chat`);
  }

  return value;
}

function validateProvenance(value, label) {
  assertObject(value, label);
  assertNoExtraKeys(value, ['mode', 'rule', 'details'], label);
  assertString(value.mode, `${label}.mode`);

  if (!['generated', 'manual'].includes(value.mode)) {
    throw new Error(`${label}.mode invalid: ${value.mode}`);
  }

  assertString(value.rule, `${label}.rule`);
  assertString(value.details, `${label}.details`);
}

export function validateGraphEdgesFile(value) {
  assertObject(value, 'graph_edges');
  assertNoExtraKeys(value, ['schema_version', 'generated_by', 'edges'], 'graph_edges');

  if (value.schema_version !== SCHEMA_VERSION) {
    throw new Error(`graph_edges.schema_version must be ${SCHEMA_VERSION}`);
  }

  assertString(value.generated_by, 'graph_edges.generated_by');

  if (!Array.isArray(value.edges)) {
    throw new Error('graph_edges.edges must be an array');
  }

  for (let i = 0; i < value.edges.length; i += 1) {
    const edge = value.edges[i];
    assertObject(edge, `graph_edges.edges[${i}]`);
    assertNoExtraKeys(edge, ['source', 'target', 'type', 'label', 'dedupe_key', 'provenance'], `graph_edges.edges[${i}]`);
    assertString(edge.source, `graph_edges.edges[${i}].source`);
    assertString(edge.target, `graph_edges.edges[${i}].target`);
    assertString(edge.type, `graph_edges.edges[${i}].type`);

    if (!EDGE_TYPES.includes(edge.type)) {
      throw new Error(`graph_edges.edges[${i}].type invalid: ${edge.type}`);
    }

    assertString(edge.label, `graph_edges.edges[${i}].label`);
    assertString(edge.dedupe_key, `graph_edges.edges[${i}].dedupe_key`);
    validateProvenance(edge.provenance, `graph_edges.edges[${i}].provenance`);
  }

  return value;
}

export function validateTagsFile(value) {
  assertObject(value, 'graph_tags');
  assertNoExtraKeys(value, ['schema_version', 'tags'], 'graph_tags');

  if (value.schema_version !== SCHEMA_VERSION) {
    throw new Error(`graph_tags.schema_version must be ${SCHEMA_VERSION}`);
  }

  if (!Array.isArray(value.tags)) {
    throw new Error('graph_tags.tags must be an array');
  }

  for (let i = 0; i < value.tags.length; i += 1) {
    const tag = value.tags[i];
    assertObject(tag, `graph_tags.tags[${i}]`);
    assertNoExtraKeys(tag, ['name', 'count'], `graph_tags.tags[${i}]`);
    assertString(tag.name, `graph_tags.tags[${i}].name`);
    assertInteger(tag.count, `graph_tags.tags[${i}].count`);
  }

  return value;
}

export function validateEventRecord(value) {
  assertObject(value, 'event_record');
  assertNoExtraKeys(
    value,
    ['schema_version', 'event_id', 'event_type', 'timestamp_utc', 'actor', 'command', 'dry_run', 'paper_id', 'changes'],
    'event_record'
  );

  if (value.schema_version !== SCHEMA_VERSION) {
    throw new Error(`event_record.schema_version must be ${SCHEMA_VERSION}`);
  }

  assertString(value.event_id, 'event_record.event_id');
  assertString(value.event_type, 'event_record.event_type');
  assertString(value.timestamp_utc, 'event_record.timestamp_utc');
  assertString(value.actor, 'event_record.actor');
  assertString(value.command, 'event_record.command');
  assertBoolean(value.dry_run, 'event_record.dry_run');

  if (value.paper_id !== null && typeof value.paper_id !== 'string') {
    throw new Error('event_record.paper_id must be string or null');
  }

  if (!Array.isArray(value.changes)) {
    throw new Error('event_record.changes must be an array');
  }

  for (let i = 0; i < value.changes.length; i += 1) {
    const change = value.changes[i];
    assertObject(change, `event_record.changes[${i}]`);
    assertNoExtraKeys(change, ['path', 'before_sha256', 'after_sha256'], `event_record.changes[${i}]`);
    assertString(change.path, `event_record.changes[${i}].path`);

    if (change.before_sha256 !== null && typeof change.before_sha256 !== 'string') {
      throw new Error(`event_record.changes[${i}].before_sha256 must be string or null`);
    }

    if (change.after_sha256 !== null && typeof change.after_sha256 !== 'string') {
      throw new Error(`event_record.changes[${i}].after_sha256 must be string or null`);
    }
  }

  return value;
}

function parseFrontMatter(markdown) {
  const match = markdown.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) {
    throw new Error('understanding markdown missing front matter');
  }

  const frontMatter = {};
  const lines = match[1].split('\n');
  for (const line of lines) {
    const parts = line.split(':');
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const value = parts.slice(1).join(':').trim();
      frontMatter[key] = value;
    }
  }

  return { frontMatter, body: markdown.slice(match[0].length) };
}

export function validateUnderstandingMarkdown(markdown) {
  if (typeof markdown !== 'string' || markdown.trim().length === 0) {
    throw new Error('understanding markdown must be a non-empty string');
  }

  const { frontMatter, body } = parseFrontMatter(markdown);

  if (Number(frontMatter.schema_version) !== SCHEMA_VERSION) {
    throw new Error(`understanding markdown schema_version must be ${SCHEMA_VERSION}`);
  }

  if (!frontMatter.paper_id) {
    throw new Error('understanding markdown missing paper_id in front matter');
  }

  for (const section of UNDERSTANDING_SECTIONS) {
    const heading = `## ${section}`;
    if (!body.includes(heading)) {
      throw new Error(`understanding markdown missing required section: ${heading}`);
    }
  }

  return {
    paper_id: frontMatter.paper_id,
    schema_version: Number(frontMatter.schema_version)
  };
}
