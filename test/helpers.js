import os from 'node:os';
import path from 'node:path';
import { promises as fs } from 'node:fs';
import { ensureWorkspaceScaffold } from '../src/papers.js';

export async function createTempWorkspace() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'paper-to-gut-'));
  await ensureWorkspaceScaffold(root);
  return root;
}

export async function readJson(filePath) {
  const text = await fs.readFile(filePath, 'utf8');
  return JSON.parse(text);
}

export async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function readEvents(rootPath) {
  const logPath = path.join(rootPath, 'events.log.jsonl');
  try {
    const content = await fs.readFile(logPath, 'utf8');
    return content
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  } catch {
    return [];
  }
}

export async function writeFile(filePath, content) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content, 'utf8');
}
