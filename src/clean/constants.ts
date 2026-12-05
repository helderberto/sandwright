import { join } from 'node:path';

// Where Sandcastle puts each run's worktree, relative to the repo.
export const WORKTREES_DIR = join('.sandcastle', 'worktrees');

export const BRANCH_PREFIX = 'sandwright/';

// The default branch, tried in order after origin/HEAD.
export const FALLBACK_DEFAULT_BRANCHES = ['main', 'master'] as const;

export const WORKTREE_KEPT = {
  live: 'live',
  dirty: 'dirty',
  locked: 'locked',
  unregistered: 'unregistered',
} as const;

export const BRANCH_KEPT = {
  current: 'current',
  live: 'live',
  checkedOut: 'checked-out',
  unmerged: 'unmerged',
  notInHead: 'not-in-head',
} as const;
