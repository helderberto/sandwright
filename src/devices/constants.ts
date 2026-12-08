export const PAIRING_TTL_MS = 5 * 60 * 1000;

export const MAX_WRONG_CODES = 5;

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const SESSION_COOKIE = 'sandwright_session';

// Writing the file on every request would be wasteful: a minute is close enough for "last seen".
export const LAST_SEEN_STEP_MS = 60 * 1000;

export const DEVICE_NAME_MAX_LENGTH = 60;

// Enough history for every run a dashboard shows, without the file growing for ever.
export const DEVICE_ACTIONS_KEPT = 500;

// What a paired device may do to a run (ADR 0017). Discard and starting work stay on the machine.
export const DEVICE_ACTIONS = ['continue', 'retry', 'resolve', 'stop'] as const;
