// With no reset time, one run tries the agent again this often.
export const PROBE_EVERY_MS = 15 * 60 * 1000;

// How often a waiting run looks whether another batch cleared the pause.
export const PAUSE_POLL_MS = 10_000;
