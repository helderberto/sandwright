// Machine stops one issue may have in one watch before it gives up, so a run that dies the same way every time ends.
export const MACHINE_RETRIES = 5;

// The wait before the first retry after a machine stop. Each further stop doubles it.
export const MACHINE_BACKOFF_MS = 60_000;

// How long the machine may keep failing its doctor checks, with a retry waiting, before the watch calls it stalled.
export const MACHINE_DOWN_MS = 30 * 60_000;
