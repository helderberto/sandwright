import { RUN_STATUS } from '#/shared';

// What a person, the dashboard or an agent can do to a run.
export const ACTION = {
  stop: 'stop',
  stopBatch: 'stopBatch',
  retry: 'retry',
  continue: 'continue',
  discard: 'discard',
} as const;

// Statuses whose sandwright run process still has the job: it may yet start, or is working.
export const LIVE_STATUSES: readonly string[] = [RUN_STATUS.queued, RUN_STATUS.running];

// A run started where another left off gets this many more agent passes, unless told otherwise.
export const DEFAULT_EXTRA_ITERATIONS = 10;

// How often sandwright run looks for control requests. A readdir a second costs next to nothing.
export const CONTROL_POLL_MS = 1000;

export const CONTROL_EXTENSION = '.json';

export const STOP_REASON = 'Stopped with sandwright stop';
