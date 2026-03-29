import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { DEFAULT_ACTOR, SCHEMA_VERSION } from './constants.js';
import { ensureDir, writeTextFileIfChanged, readTextFile, exists } from './fs-utils.js';
import { stableStringify } from './stable-json.js';
import { validateEventRecord } from './schemas.js';

export function nowUtcIso() {
  return new Date().toISOString();
}

export function todayUtcDate() {
  return nowUtcIso().slice(0, 10);
}

export function buildEventRecord({ event_type, command, dry_run, paper_id = null, changes = [], actor = DEFAULT_ACTOR }) {
  const record = {
    schema_version: SCHEMA_VERSION,
    event_id: randomUUID(),
    event_type,
    timestamp_utc: nowUtcIso(),
    actor,
    command,
    dry_run,
    paper_id,
    changes
  };

  validateEventRecord(record);
  return record;
}

export async function appendEvent(rootPath, record) {
  validateEventRecord(record);
  const logPath = path.join(rootPath, 'events.log.jsonl');
  await ensureDir(path.dirname(logPath));

  const line = stableStringify(record, 0);
  if (await exists(logPath)) {
    const current = await readTextFile(logPath);
    await writeTextFileIfChanged(logPath, `${current}${line}`);
    return;
  }

  await writeTextFileIfChanged(logPath, line);
}
