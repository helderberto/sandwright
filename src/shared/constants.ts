export const SANDBOX = { seatbelt: 'seatbelt', bwrap: 'bwrap' } as const;

export const SANDBOXES = Object.values(SANDBOX);

// Every branch sandwright makes is under this, and it only ever deletes or reuses one there.
export const BRANCH_PREFIX = 'sandwright/';

export const SECRET_PATTERN =
  /\b(?:sk-ant-|sk-|ghp_|gho_|ghs_|github_pat_|xox[bp]-)\w+|\bAKIA[0-9A-Z]{16}\b|-----BEGIN [A-Z ]*PRIVATE KEY-----/;

// Shorter values would match ordinary text by chance.
export const MIN_SECRET_LENGTH = 8;

export const RUN_STATUS = {
  queued: 'queued',
  running: 'running',
  done: 'done',
  incomplete: 'incomplete',
  failed: 'failed',
  stopped: 'stopped',
  interrupted: 'interrupted',
} as const;
