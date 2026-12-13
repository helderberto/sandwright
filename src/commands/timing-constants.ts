// A run the budget catches mid-pass may finish it for this long, then stops and keeps its branch.
export const BUDGET_GRACE_MS = 15 * 60 * 1000;

// How often --watch checks GitHub for ready issues, without --poll.
export const DEFAULT_POLL_MS = 5 * 60 * 1000;

// How often a run held by an open sandwright pull request checks whether it merged or closed.
export const PULL_HOLD_POLL_MS = 60 * 1000;
