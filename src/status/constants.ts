import { RUN_STATUS, type RunStatus } from '#/shared';

export const ATTENTION: readonly RunStatus[] = [
  RUN_STATUS.failed,
  RUN_STATUS.incomplete,
  RUN_STATUS.blocked,
  RUN_STATUS.interrupted,
  RUN_STATUS.stopped,
];

export const ATTENTION_MARK = '!';

export const RED = { open: '\u001B[31m', close: '\u001B[39m' } as const;

export const COLUMN = {
  status: 'STATUS',
  task: 'TASK',
  repo: 'REPO',
  branch: 'BRANCH',
  time: 'TIME',
  commits: 'COMMITS',
} as const;

export type Column = keyof typeof COLUMN;

export const COLUMNS: readonly Column[] = ['status', 'task', 'repo', 'branch', 'time', 'commits'];

// A narrow terminal loses these first, in order. Status and task always stay.
export const DROP_ORDER: readonly Column[] = ['branch', 'repo', 'commits', 'time'];

export const GAP = '  ';

export const NO_RUNS = 'No runs in the last seven days. Start one with sandwright run.';

export const POLL_MS = 1000;
