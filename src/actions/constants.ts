import { RUN_STATUS } from '#/shared';

// What a person, the dashboard or an agent can do to a run.
export const ACTION = {
  stop: 'stop',
  stopBatch: 'stopBatch',
  retry: 'retry',
  continue: 'continue',
  discard: 'discard',
  resolve: 'resolve',
  unresolve: 'unresolve',
  approve: 'approve',
  ready: 'ready',
  close: 'close',
} as const;

// Statuses whose sandwright run process still has the job: it may yet start, or is working.
export const LIVE_STATUSES: readonly string[] = [
  RUN_STATUS.queued,
  RUN_STATUS.running,
  RUN_STATUS.paused,
];

// Statuses of a run that ended short, for a person to look at until it's resolved.
export const ATTENTION_STATUSES: readonly string[] = [
  RUN_STATUS.failed,
  RUN_STATUS.incomplete,
  RUN_STATUS.blocked,
  RUN_STATUS.stopped,
  RUN_STATUS.interrupted,
];

// A run started where another left off gets this many more agent passes, unless told otherwise.
export const DEFAULT_EXTRA_ITERATIONS = 10;

// How often sandwright run looks for control requests. A readdir a second costs next to nothing.
export const CONTROL_POLL_MS = 1000;

export const CONTROL_EXTENSION = '.json';

export const STOP_REASON = 'Stopped with sandwright stop';

// A retry or continue holds this lock from before it spawns until the run has queued its record.
export const START_LOCK_EXTENSION = '.starting';

// A lock this old is from a start that died before its run could queue: it's ignored.
export const START_LOCK_MAX_AGE_MS = 2 * 60 * 1000;

// How the starting action tells the run it spawns which lock to release.
export const START_LOCK_ENV = 'SANDWRIGHT_START_LOCK';

// How a retry or continue tells the run it spawns which run it comes from.
export const LINEAGE_ENV = 'SANDWRIGHT_LINEAGE';

// How sandwright resume tells the run it spawns how often its task was resumed, and after what gap.
export const RESUME_ENV = 'SANDWRIGHT_RESUME';

// The longest note sandwright continue takes, in characters: guidance, not a second brief.
export const NOTE_CAP = 2000;

// How long retry and continue wait to learn whether the run they spawned queued, and how often they look.
export const START_WAIT_MS = 20_000;
export const START_POLL_MS = 250;

// What of a dead start's log goes into the reason: this many lines, at most this many characters.
export const START_LOG_LINES = 3;
export const START_LOG_MAX_CHARS = 300;
