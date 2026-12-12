// A task resumed this many times in a row is left for a person.
export const MAX_RESUMES = 2;

// Older batches are history, not work to pick up: their records are pruned by now.
export const BATCH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export const LEFT_REASON = {
  discarded: 'discarded',
  resolved: 'resolved',
  stopped: 'stopped',
  resumedTwice: 'resumed twice already',
  budget: 'budget ran out',
} as const;

// A step past this is left running: resume must end, so the service can start the dashboard.
export const STEP_TIMEOUT_MS = 2 * 60 * 1000;
