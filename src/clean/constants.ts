import { join } from 'node:path';

// Where each run's worktree sits, relative to the repo.
export const WORKTREES_DIR = join('.sandwright', 'worktrees');

// Where runs before the rename put theirs. Those stay there until clean removes them.
export const LEGACY_WORKTREES_DIR = join('.sandcastle', 'worktrees');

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
