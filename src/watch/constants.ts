// Machine stops one issue may have in one watch before it gives up, so a run that dies the same way every time ends.
export const MACHINE_RETRIES = 5;

// The wait before the first retry after a machine stop. Each further stop doubles it.
export const MACHINE_BACKOFF_MS = 60_000;
