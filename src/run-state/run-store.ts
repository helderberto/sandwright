import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { RunRecord } from '#/shared';
import { RECORD_EXTENSION, RECORD_MAX_AGE_MS, RUN_ID_PATTERN } from './constants.ts';
import { isProcessAlive } from './is-process-alive.ts';
import { newestFirst, parseRunRecord } from './parse-run-record.ts';
import { withLiveness } from './run-record.ts';

const recordFiles = async (dir: string) => {
  const names = await readdir(dir).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  });
  return names.filter((name) => name.endsWith(RECORD_EXTENSION)).sort();
};

// A reader never sees half a file: the record lands under its name in one rename.
const isoNow = () => new Date().toISOString();

export const writeRunRecord = async ({
  dir,
  record,
  now = isoNow,
}: {
  dir: string;
  record: RunRecord;
  now?: () => string;
}) => {
  await mkdir(dir, { recursive: true });
  const path = join(dir, `${record.id}${RECORD_EXTENSION}`);
  const temp = `${path}.${process.pid}.tmp`;
  await writeFile(temp, `${JSON.stringify({ ...record, updatedAt: now() }, null, 2)}\n`);
  await rename(temp, path);
};

const readRecord = async (path: string) => {
  try {
    return parseRunRecord(JSON.parse(await readFile(path, 'utf8')));
  } catch {
    return null;
  }
};

export const readRunRecords = async ({
  dir,
  isAlive = isProcessAlive,
}: {
  dir: string;
  isAlive?: (pid: number) => boolean;
}): Promise<readonly RunRecord[]> => {
  const records = await Promise.all(
    (await recordFiles(dir)).map((name) => readRecord(join(dir, name))),
  );
  return newestFirst(
    records.flatMap((record) => (record === null ? [] : [withLiveness({ record, isAlive })])),
  );
};

// Fresh from disk, for an action about to change the run.
export const readRunRecord = async ({
  dir,
  id,
  isAlive = isProcessAlive,
}: {
  dir: string;
  id: string;
  isAlive?: (pid: number) => boolean;
}): Promise<RunRecord | null> => {
  if (!RUN_ID_PATTERN.test(id)) {
    return null;
  }
  const record = await readRecord(join(dir, `${id}${RECORD_EXTENSION}`));
  return record === null || record.id !== id ? null : withLiveness({ record, isAlive });
};

export const removeRunRecord = async ({ dir, id }: { dir: string; id: string }) => {
  if (!RUN_ID_PATTERN.test(id)) {
    throw new Error(`Invalid run id: ${id}`);
  }
  await rm(join(dir, `${id}${RECORD_EXTENSION}`), { force: true });
};

export const pruneRunRecords = async ({
  dir,
  now = Date.now(),
  maxAgeMs = RECORD_MAX_AGE_MS,
}: {
  dir: string;
  now?: number;
  maxAgeMs?: number;
}) => {
  const names = await recordFiles(dir);
  const stale = await Promise.all(
    names.map(async (name) => {
      const { mtimeMs } = await stat(join(dir, name));
      return now - mtimeMs > maxAgeMs ? [name] : [];
    }),
  );
  await Promise.all(stale.flat().map((name) => rm(join(dir, name), { force: true })));
  return stale.flat();
};

// Cheap to compute every second: names, sizes and times, never contents.
export const runsSignature = async (dir: string) => {
  const names = await recordFiles(dir);
  const parts = await Promise.all(
    names.map(async (name) => {
      const info = await stat(join(dir, name)).catch(() => null);
      return info === null ? name : `${name}:${info.size}:${info.mtimeMs}`;
    }),
  );
  return parts.join('|');
};
