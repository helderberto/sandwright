export const RUN_ID_PATTERN = /^[A-Za-z0-9._-]+$/;

export const RECORD_EXTENSION = '.json';

// Records older than this are pruned when a run starts.
export const RECORD_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

// The agent can print many lines a second: its activity is saved at most this often.
export const ACTIVITY_SAVE_MS = 15_000;

// The error a run ends with when its reviewer never approved it.
export const REVIEW_NOT_PASSED = 'Review not passed';
