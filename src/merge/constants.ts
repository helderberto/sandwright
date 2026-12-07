// A branch that changes these could run code with the repo's secrets as soon as it's pushed,
// or change the CI that decides whether it merges.
export const GUARDED_DIR = '.github/';

// git diff runs no program the repo's config names: the branch is the agent's work.
export const DIFF = ['diff', '--no-ext-diff', '--no-textconv'] as const;

// git merge-tree exits with this when the branches conflict, and still lists the files.
export const MERGE_TREE_CONFLICTS = 1;
