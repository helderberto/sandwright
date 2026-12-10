const MINUTE_IN_MS = 60_000;

export const SETUP_TIMEOUT_MS = 10 * MINUTE_IN_MS;
// An agent waiting on a full test suite prints nothing until it ends.
export const IDLE_TIMEOUT_MS = 30 * MINUTE_IN_MS;

// Lets code and tests tell they run inside a sandwright run, where the sandbox blocks some host access.
export const SANDBOX_MARKER = 'SANDWRIGHT_SANDBOX';
