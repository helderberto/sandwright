import { formatClean } from './format-clean.ts';
import type { BranchFact, CleanPlan, WorktreeFact } from './types.ts';

const worktree = (name: string, overrides: Partial<WorktreeFact> = {}): WorktreeFact => ({
  path: `/home/me/app/.sandcastle/worktrees/${name}`,
  name,
  branch: null,
  registered: true,
  exists: true,
  locked: false,
  dirtyFiles: 0,
  ...overrides,
});

const branch = (name: string, overrides: Partial<BranchFact> = {}): BranchFact => ({
  name,
  ahead: 0,
  mergedIntoHead: true,
  ...overrides,
});

const EMPTY: CleanPlan = {
  removeWorktrees: [],
  pruneWorktrees: [],
  keptWorktrees: [],
  branches: null,
};

const FULL: CleanPlan = {
  removeWorktrees: [
    { worktree: worktree('sandwright-a'), force: false },
    { worktree: worktree('sandwright-b', { dirtyFiles: 1 }), force: true },
  ],
  pruneWorktrees: [worktree('sandwright-gone', { exists: false })],
  keptWorktrees: [
    { worktree: worktree('sandwright-c', { dirtyFiles: 2 }), reason: 'dirty' },
    { worktree: worktree('sandwright-d'), reason: 'live' },
    { worktree: worktree('sandwright-e', { locked: true }), reason: 'locked' },
    { worktree: worktree('stray', { registered: false }), reason: 'unregistered' },
  ],
  branches: {
    defaultBranch: 'origin/main',
    delete: [branch('sandwright/a'), branch('sandwright/b')],
    kept: [
      { branch: branch('sandwright/f', { ahead: 3 }), reason: 'unmerged' },
      { branch: branch('sandwright/g', { ahead: 1 }), reason: 'unmerged' },
      { branch: branch('sandwright/c'), reason: 'checked-out' },
      { branch: branch('sandwright/d'), reason: 'live' },
      { branch: branch('sandwright/h'), reason: 'current' },
      { branch: branch('sandwright/i', { mergedIntoHead: false }), reason: 'not-in-head' },
    ],
  },
};

describe('formatClean', () => {
  it('says so when there is nothing to clean', () => {
    expect(formatClean({ plan: EMPTY, applied: false, errors: [] })).toBe(
      ['No worktrees in .sandcastle/worktrees/.', '', 'Nothing to clean.'].join('\n'),
    );
  });

  it('lists the plan, item by item, and changes nothing without --yes', () => {
    expect(formatClean({ plan: FULL, applied: false, errors: [] })).toBe(
      [
        'Worktrees in .sandcastle/worktrees/:',
        '  sandwright-a     would remove',
        '  sandwright-b     would remove, with its uncommitted changes (1 file)',
        '  sandwright-gone  would prune: its folder is gone',
        '  sandwright-c     kept: has uncommitted changes (2 files), --force removes it',
        '  sandwright-d     kept: used by a running run',
        '  sandwright-e     kept: locked, git worktree unlock it first',
        "  stray            kept: not a git worktree, delete the folder yourself if it's yours to delete",
        '',
        'sandwright/ branches, against origin/main:',
        '  sandwright/a  would delete',
        '  sandwright/b  would delete',
        '  sandwright/f  kept: not merged (3 commits ahead)',
        '  sandwright/g  kept: not merged (1 commit ahead)',
        '  sandwright/c  kept: checked out in a worktree',
        '  sandwright/d  kept: used by a running run',
        '  sandwright/h  kept: the current branch',
        '  sandwright/i  kept: merged into origin/main but not into the current branch, which git branch -d needs',
        '',
        'Would remove 2 worktrees, keep 1 with uncommitted changes, 1 used by a running run, 1 locked and 1 not a git worktree, prune 1 stale worktree, delete 2 merged branches, keep 2 not merged, 3 in use and 1 merged only into origin/main.',
        'Nothing changed. Run again with --yes to do it.',
      ].join('\n'),
    );
  });

  it('reports what it did with --yes', () => {
    const plan: CleanPlan = {
      ...EMPTY,
      removeWorktrees: [
        { worktree: worktree('sandwright-a'), force: false },
        { worktree: worktree('sandwright-b'), force: false },
        { worktree: worktree('sandwright-c'), force: false },
      ],
      keptWorktrees: [{ worktree: worktree('sandwright-d', { dirtyFiles: 1 }), reason: 'dirty' }],
      branches: {
        defaultBranch: 'main',
        delete: [branch('sandwright/a'), branch('sandwright/b')],
        kept: [],
      },
    };

    expect(formatClean({ plan, applied: true, errors: [] }).split('\n').slice(-1)).toEqual([
      'Removed 3 worktrees, kept 1 with uncommitted changes, deleted 2 merged branches.',
    ]);
    expect(formatClean({ plan, applied: true, errors: [] })).toContain('  sandwright-a  removed');
  });

  it('lists the git errors, and counts them', () => {
    const output = formatClean({
      plan: EMPTY,
      applied: true,
      errors: ['git worktree remove failed: fatal: busy'],
    });

    expect(output.split('\n').slice(-3)).toEqual([
      'Error: git worktree remove failed: fatal: busy',
      '',
      'Nothing to clean. 1 git command failed.',
    ]);
  });

  it('says when there are no sandwright branches', () => {
    const plan: CleanPlan = { ...EMPTY, branches: { defaultBranch: 'main', delete: [], kept: [] } };

    expect(formatClean({ plan, applied: false, errors: [] })).toContain('No sandwright/ branches.');
  });
});
