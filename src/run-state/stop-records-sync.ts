import { readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LIVE_STATUSES, type RunRecord } from '#/shared';
import { RECORD_EXTENSION } from './constants.ts';
import { parseRunRecord } from './parse-run-record.ts';
import { finishedRecord } from './run-record.ts';

const readSync = (path: string): RunRecord | null => {
  try {
    return parseRunRecord(JSON.parse(readFileSync(path, 'utf8')));
  } catch {
    return null;
  }
};

const listSync = (dir: string): readonly string[] => {
  try {
    return readdirSync(dir);
  } catch {
    return [];
  }
};

// A watch saves its runs as it finds them, so Ctrl-C looks them up by batch.
export const batchRunIdsSync = ({ dir, batchId }: { dir: string; batchId: string }) =>
  listSync(dir)
    .filter((name) => name.endsWith(RECORD_EXTENSION))
    .map((name) => readSync(join(dir, name)))
    .filter((record): record is RunRecord => record?.batchId === batchId)
    .map(({ id }) => id);

// A SIGINT handler may exit the process in the same tick, so nothing async would land.
export const stopRecordsSync = ({
  dir,
  ids,
  reason,
  now,
}: {
  dir: string;
  ids: readonly string[];
  reason: string;
  now: string;
}) => {
  ids.forEach((id) => {
    const path = join(dir, `${id}${RECORD_EXTENSION}`);
    const record = readSync(path);
    if (record === null || !LIVE_STATUSES.includes(record.status)) {
      return;
    }
    const stopped = {
      ...finishedRecord({ record, outcome: new Error(reason), aborted: true, now }),
      updatedAt: now,
    };
    const temp = `${path}.${process.pid}.sync.tmp`;
    writeFileSync(temp, `${JSON.stringify(stopped, null, 2)}\n`);
    renameSync(temp, path);
  });
};
