export const PAIRING_TTL_MS = 5 * 60 * 1000;

export const MAX_WRONG_CODES = 5;

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const SESSION_COOKIE = 'sandwright_session';

// Writing the file on every request would be wasteful: a minute is close enough for "last seen".
export const LAST_SEEN_STEP_MS = 60 * 1000;

export const DEVICE_NAME_MAX_LENGTH = 60;
