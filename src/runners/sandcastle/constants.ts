const MINUTE_IN_SECONDS = 60;
const MINUTE_IN_MS = MINUTE_IN_SECONDS * 1000;

export const SETUP_TIMEOUT_MS = 10 * MINUTE_IN_MS;
// An agent waiting on a full test suite prints nothing until it ends.
export const IDLE_TIMEOUT_SECONDS = 30 * MINUTE_IN_SECONDS;
// A monorepo's node_modules can take minutes to copy while other runs work.
export const COPY_TIMEOUT_MS = 10 * MINUTE_IN_MS;
