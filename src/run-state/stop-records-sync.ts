import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { RunRecord } from '#/shared';
import { RECORD_EXTENSION } from './constants.ts';
import { parseRunRecord } from './parse-run-record.ts';
import { ACTIVE, finishedRecord } from './run-record.ts';

const readSync = (path: string): RunRecord | null => {
  try {
    return parseRunRecord(JSON.parse(readFileSync(path, 'utf8')));
  } catch {
    return null;
  }
};

// Sandcastle's SIGINT handler exits the process in the same tick, so nothing async would land.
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
    if (record === null || !ACTIVE.includes(record.status)) {
      return;
    }
    const stopped = finishedRecord({ record, outcome: new Error(reason), aborted: true, now });
    const temp = `${path}.${process.pid}.sync.tmp`;
    writeFileSync(temp, `${JSON.stringify(stopped, null, 2)}\n`);
    renameSync(temp, path);
  });
};
