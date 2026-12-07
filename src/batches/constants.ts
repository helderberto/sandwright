export const TASK_STATUS = {
  queued: 'queued',
  running: 'running',
  // Finished its task, not merged or published yet.
  done: 'done',
  landed: 'landed',
  // Failed, incomplete or stopped: for a person, never resumed.
  ended: 'ended',
} as const;

export const BATCH_EXTENSION = '.json';
