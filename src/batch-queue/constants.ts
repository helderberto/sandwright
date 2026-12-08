export const BATCH_EXTENSION = '.json';
export const LOCK_EXTENSION = '.lock';
// How often the runner checks whether a continued run's process has ended.
export const DETACHED_POLL_MS = 5000;
export const CONTINUE = 'continue';

export const QUEUE_USAGE =
  'Usage: sandwright queue [--repo <path>] | add --issues <n...> | add --pr <n...> | add --continue <run-id> [options] | rm <batch-id> | run';
