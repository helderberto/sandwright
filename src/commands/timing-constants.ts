// A run the budget catches mid-pass may finish it for this long, then stops and keeps its branch.
export const BUDGET_GRACE_MS = 15 * 60 * 1000;

// How often --watch checks GitHub for ready issues, without --poll.
export const DEFAULT_POLL_MS = 5 * 60 * 1000;

// Seatbelt puts each sandbox's temp dir under the host's. macOS caps socket paths at 104 characters,
// and the default /var/folders path pushes tools like tsx past it.
export const SEATBELT_TMPDIR = '/private/tmp';
