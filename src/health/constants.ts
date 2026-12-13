// Runs in a row that must end the same way before the project pauses.
export const STREAK = 3;

// Inside the control folder: one file per project.
export const HEALTH_DIR = 'health';

// How often a paused project's cause is checked again, when something can check it.
export const RECHECK_MS = 5 * 60_000;
