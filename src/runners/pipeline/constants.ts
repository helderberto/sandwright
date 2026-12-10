// Claude's context window, and the long one a model id ending in [1m] asks for.
export const CONTEXT_WINDOW = 200_000;
export const LONG_CONTEXT_WINDOW = 1_000_000;
export const LONG_CONTEXT_SUFFIX = '[1m]';

// Review rounds before a run that still has findings goes to you.
export const REVIEW_ROUNDS = 2;
