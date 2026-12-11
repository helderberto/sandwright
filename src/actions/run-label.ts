import type { RunRecord } from '#/shared';

// A run as people name it: #33 for an issue run, its name otherwise.
export const runLabel = (record: Pick<RunRecord, 'issue' | 'name'>) =>
  record.issue === null ? record.name : `#${record.issue.number}`;
