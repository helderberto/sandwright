export const RUN_ID_PATTERN = /^[A-Za-z0-9._-]+$/;

export const RECORD_EXTENSION = '.json';

// Records older than this are pruned when a run starts.
export const RECORD_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
