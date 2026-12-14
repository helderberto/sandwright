export const TIERS = ['review', 'auto'] as const;

// Paths whose change always waits for a person, whatever the policy says.
export const ALWAYS_REVIEW_DIRS = ['.github/'] as const;
