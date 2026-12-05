import { leftoverCount, planClean } from './plan-clean.ts';
import type { BranchFact, CleanFacts, WorktreeFact } from './types.ts';

const DIR = '/home/me/app/.sandcastle/worktrees';

const worktree = (name: string, overrides: Partial<WorktreeFact> = {}): WorktreeFact => ({
  path: `${DIR}/${name}`,
  name,
  branch: `sandwright/${name}`,
  registered: true,
  exists: true,
  locked: false,
  dirtyFiles: 0,
  ...overrides,
});

const branch = (name: string, overrides: Partial<BranchFact> = {}): BranchFact => ({
  name: `sandwright/${name}`,
  ahead: 0,
  mergedIntoHead: true,
  ...overrides,
});

const facts = (overrides: Partial<CleanFacts> = {}): CleanFacts => ({
  worktrees: [],
  checkedOutElsewhere: [],
  currentBranch: 'main',
  branches: null,
  liveBranches: [],
  force: false,
  ...overrides,
});

describe('planClean: worktrees', () => {
  it('removes a clean worktree no run is using', () => {
    const plan = planClean(facts({ worktrees: [worktree('a')] }));

    expect(plan.removeWorktrees).toEqual([{ worktree: worktree('a'), force: false }]);
    expect(plan.keptWorktrees).toEqual([]);
  });

  it('keeps the worktree of a live run, matched by branch or by folder name', () => {
    const byBranch = worktree('a');
    const byName = worktree('sandwright-b-1010', { branch: null });
    const plan = planClean(
      facts({
        worktrees: [byBranch, byName],
        liveBranches: ['sandwright/a', 'sandwright/b-1010'],
      }),
    );

    expect(plan.removeWorktrees).toEqual([]);
    expect(plan.keptWorktrees).toEqual([
      { worktree: byBranch, reason: 'live' },
      { worktree: byName, reason: 'live' },
    ]);
  });

  it('keeps a live run even with --force', () => {
    const plan = planClean(
      facts({
        worktrees: [worktree('a', { dirtyFiles: 3 })],
        liveBranches: ['sandwright/a'],
        force: true,
      }),
    );

    expect(plan.keptWorktrees.map(({ reason }) => reason)).toEqual(['live']);
  });

  it('keeps a worktree with uncommitted changes', () => {
    const dirty = worktree('a', { dirtyFiles: 2 });

    expect(planClean(facts({ worktrees: [dirty] })).keptWorktrees).toEqual([
      { worktree: dirty, reason: 'dirty' },
    ]);
  });

  it('removes a worktree with uncommitted changes, by force, with --force', () => {
    const dirty = worktree('a', { dirtyFiles: 2 });

    expect(planClean(facts({ worktrees: [dirty], force: true })).removeWorktrees).toEqual([
      { worktree: dirty, force: true },
    ]);
  });

  it('keeps a locked worktree, even with --force', () => {
    const locked = worktree('a', { locked: true });

    expect(planClean(facts({ worktrees: [locked], force: true })).keptWorktrees).toEqual([
      { worktree: locked, reason: 'locked' },
    ]);
  });

  it("keeps a folder git doesn't know as a worktree", () => {
    const stray = worktree('a', { registered: false, branch: null });

    expect(planClean(facts({ worktrees: [stray], force: true })).keptWorktrees).toEqual([
      { worktree: stray, reason: 'unregistered' },
    ]);
  });

  it('prunes a worktree whose folder is gone', () => {
    const gone = worktree('a', { exists: false });
    const plan = planClean(facts({ worktrees: [gone] }));

    expect(plan.pruneWorktrees).toEqual([gone]);
    expect(plan.removeWorktrees).toEqual([]);
  });

  it('plans no branches without --branches', () => {
    expect(planClean(facts()).branches).toBeNull();
  });
});

describe('planClean: branches', () => {
  const withBranches = (
    branches: readonly BranchFact[],
    overrides: Partial<CleanFacts> = {},
  ): CleanFacts => facts({ branches: { defaultBranch: 'origin/main', branches }, ...overrides });

  it('deletes a merged branch', () => {
    expect(planClean(withBranches([branch('a')])).branches).toEqual({
      defaultBranch: 'origin/main',
      delete: [branch('a')],
      kept: [],
    });
  });

  it('keeps an unmerged branch', () => {
    const ahead = branch('a', { ahead: 3, mergedIntoHead: false });

    expect(planClean(withBranches([ahead])).branches?.kept).toEqual([
      { branch: ahead, reason: 'unmerged' },
    ]);
  });

  it('keeps the current branch', () => {
    const current = branch('a');

    expect(
      planClean(withBranches([current], { currentBranch: 'sandwright/a' })).branches?.kept,
    ).toEqual([{ branch: current, reason: 'current' }]);
  });

  it('keeps the branch of a live run', () => {
    expect(
      planClean(withBranches([branch('a')], { liveBranches: ['sandwright/a'] })).branches?.kept,
    ).toEqual([{ branch: branch('a'), reason: 'live' }]);
  });

  it('keeps a branch checked out in a kept worktree, or in a worktree elsewhere', () => {
    const plan = planClean(
      withBranches([branch('a'), branch('b')], {
        worktrees: [worktree('a', { dirtyFiles: 1 })],
        checkedOutElsewhere: ['sandwright/b'],
      }),
    );

    expect(plan.branches?.kept).toEqual([
      { branch: branch('a'), reason: 'checked-out' },
      { branch: branch('b'), reason: 'checked-out' },
    ]);
  });

  it('deletes the branch of a worktree it removes', () => {
    const plan = planClean(withBranches([branch('a')], { worktrees: [worktree('a')] }));

    expect(plan.branches?.delete).toEqual([branch('a')]);
  });

  it('keeps a branch merged into the default branch but not the current one', () => {
    const elsewhere = branch('a', { mergedIntoHead: false });

    expect(planClean(withBranches([elsewhere])).branches?.kept).toEqual([
      { branch: elsewhere, reason: 'not-in-head' },
    ]);
  });
});

describe('leftoverCount', () => {
  it('counts worktree folders no live run uses', () => {
    const plan = planClean(
      facts({
        worktrees: [
          worktree('a'),
          worktree('b', { dirtyFiles: 1 }),
          worktree('c'),
          worktree('d', { exists: false }),
        ],
        liveBranches: ['sandwright/c'],
      }),
    );

    expect(leftoverCount(plan)).toBe(2);
  });
});
