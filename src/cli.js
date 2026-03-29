#!/usr/bin/env node

import path from 'node:path';
import process from 'node:process';
import { cmdApplyGraph, cmdGenerateBlog, cmdIngest, cmdProposeGraph, cmdResume } from './commands.js';

const HELP_TEXT = `paper-to-gut CLI\n\nCommands:\n  ingest --title <title> --year <year> [--authors a,b] [--arxiv <id_or_url>] [--venue <venue>] [--tags a,b] [--concepts a,b] [--builds-on a,b] [--inspired a,b] [--custom-annotations a,b] [--confirm] [--json]\n  resume --slug <paper-slug> [--json]\n  generate-blog --slug <paper-slug> [--content-type conceptual-explainer] [--confirm] [--json]\n  propose-graph [--json]\n  apply-graph [--confirm] [--json]\n\nGlobal options:\n  --root <path>   Workspace root (default: current working directory)\n  --json          Emit JSON response\n`;

function normalizeKey(key) {
  return key.replace(/-/g, '_');
}

function parseArgs(argv) {
  const args = {};

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) {
      continue;
    }

    const key = normalizeKey(token.slice(2));
    const next = argv[i + 1];

    if (!next || next.startsWith('--')) {
      args[key] = true;
      continue;
    }

    args[key] = next;
    i += 1;
  }

  args.confirm = args.confirm === true || args.confirm === 'true' || args.confirm === '1';
  args.json = args.json === true || args.json === 'true' || args.json === '1';

  return args;
}

function printHuman(result) {
  const lines = [];
  lines.push(`command: ${result.command}`);
  lines.push(`ok: ${result.ok}`);

  if (typeof result.dry_run === 'boolean') {
    lines.push(`dry_run: ${result.dry_run}`);
  }

  if (result.slug) {
    lines.push(`slug: ${result.slug}`);
  }

  if (result.hash) {
    lines.push(`graph_hash: ${result.hash}`);
  }

  if (typeof result.changed === 'boolean') {
    lines.push(`changed: ${result.changed}`);
  }

  if (result.message) {
    lines.push(`message: ${result.message}`);
  }

  if (result.changes) {
    lines.push(`changes: ${result.changes.length}`);
    for (const change of result.changes) {
      lines.push(`  - ${change.path}`);
    }
  }

  if (result.next_section) {
    lines.push(`next_section: ${result.next_section}`);
  }

  if (result.requires_confirmation) {
    lines.push('requires_confirmation: true');
  }

  process.stdout.write(`${lines.join('\n')}\n`);
}

async function main() {
  const argv = process.argv.slice(2);
  const command = argv[0];

  if (!command || command === 'help' || command === '--help') {
    process.stdout.write(HELP_TEXT);
    return;
  }

  const args = parseArgs(argv.slice(1));
  const rootPath = args.root ? path.resolve(args.root) : process.cwd();

  let result;

  if (command === 'ingest') {
    result = await cmdIngest(rootPath, args);
  } else if (command === 'resume') {
    result = await cmdResume(rootPath, args);
  } else if (command === 'generate-blog') {
    result = await cmdGenerateBlog(rootPath, args);
  } else if (command === 'propose-graph') {
    result = await cmdProposeGraph(rootPath, args);
  } else if (command === 'apply-graph') {
    result = await cmdApplyGraph(rootPath, args);
  } else {
    throw new Error(`Unknown command: ${command}`);
  }

  if (args.json) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    return;
  }

  printHuman(result);
}

main().catch((error) => {
  const jsonRequested = process.argv.includes('--json');
  if (jsonRequested) {
    process.stderr.write(`${JSON.stringify({ ok: false, error: error.message }, null, 2)}\n`);
  } else {
    process.stderr.write(`Error: ${error.message}\n`);
  }
  process.exit(1);
});
