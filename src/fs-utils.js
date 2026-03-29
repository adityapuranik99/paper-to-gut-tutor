import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { stableStringify } from './stable-json.js';

export async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

export async function readTextFile(filePath) {
  return fs.readFile(filePath, 'utf8');
}

export async function writeTextFile(filePath, content) {
  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, content, 'utf8');
}

export async function writeTextFileIfChanged(filePath, content) {
  const beforeHash = await fileSha256(filePath);
  let shouldWrite = true;

  if (beforeHash !== null) {
    const current = await readTextFile(filePath);
    if (current === content) {
      shouldWrite = false;
    }
  }

  if (shouldWrite) {
    await writeTextFile(filePath, content);
  }

  const afterHash = await fileSha256(filePath);

  return {
    changed: shouldWrite,
    before_sha256: beforeHash,
    after_sha256: afterHash
  };
}

export async function readJsonFile(filePath, validator) {
  let raw;
  try {
    raw = await fs.readFile(filePath, 'utf8');
  } catch (error) {
    throw new Error(`Could not read JSON file at ${filePath}: ${error.message}`);
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`Invalid JSON at ${filePath}: ${error.message}`);
  }

  if (validator) {
    try {
      validator(parsed);
    } catch (error) {
      throw new Error(`Schema validation failed for ${filePath}: ${error.message}`);
    }
  }

  return parsed;
}

export async function writeJsonFile(filePath, data) {
  const content = stableStringify(data);
  return writeTextFileIfChanged(filePath, content);
}

export async function fileSha256(filePath) {
  try {
    const content = await fs.readFile(filePath);
    return createHash('sha256').update(content).digest('hex');
  } catch {
    return null;
  }
}

export async function listDirectories(parentPath) {
  if (!(await exists(parentPath))) {
    return [];
  }

  const entries = await fs.readdir(parentPath, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
}

export function toPosixRelative(rootPath, absolutePath) {
  return path.relative(rootPath, absolutePath).split(path.sep).join('/');
}
