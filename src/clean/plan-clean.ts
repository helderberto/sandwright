import { BRANCH_KEPT, WORKTREE_KEPT } from './constants.ts';
import type {
  BranchFact,
  BranchKept,
  CleanFacts,
  CleanPlan,
  KeptWorktree,
  WorktreeFact,
  WorktreeKept,
  WorktreeRemoval,
} from './types.ts';

type WorktreeVerdict =
  | { readonly action: 'remove'; readonly force: boolean }
  | { readonly action: 'prune' }
  | { readonly action: 'keep'; readonly reason: WorktreeKept };

// Sandcastle names a worktree's folder after its branch, with every / made a -.
const folderOf = (branch: string) => branch.replaceAll('/', '-');

const isLive = ({ worktree, live }: { worktree: WorktreeFact; live: readonly string[] }) =>
  live.some((branch) => branch === worktree.branch || folderOf(branch) === worktree.name);

const worktreeVerdict = ({
  worktree,
  facts,
}: {
  worktree: WorktreeFact;
  facts: CleanFacts;
}): WorktreeVerdict => {
  if (isLive({ worktree, live: facts.liveBranches })) {
    return { action: 'keep', reason: WORKTREE_KEPT.live };
  }
  if (!worktree.exists) {
    return { action: 'prune' };
  }
  if (!worktree.registered) {
    return { action: 'keep', reason: WORKTREE_KEPT.unregistered };
  }
  if (worktree.locked) {
    return { action: 'keep', reason: WORKTREE_KEPT.locked };
  }
  const dirty = worktree.dirtyFiles > 0;
  if (dirty && !facts.force) {
    return { action: 'keep', reason: WORKTREE_KEPT.dirty };
  }
  return { action: 'remove', force: dirty };
};

const branchVerdict = ({
  branch,
  facts,
  checkedOut,
}: {
  branch: BranchFact;
  facts: CleanFacts;
  checkedOut: readonly string[];
}): BranchKept | null => {
  if (branch.name === facts.currentBranch) {
    return BRANCH_KEPT.current;
  }
  if (facts.liveBranches.includes(branch.name)) {
    return BRANCH_KEPT.live;
  }
  if (checkedOut.includes(branch.name)) {
    return BRANCH_KEPT.checkedOut;
  }
  if (branch.ahead > 0) {
    return BRANCH_KEPT.unmerged;
  }
  return branch.mergedIntoHead ? null : BRANCH_KEPT.notInHead;
};

const planBranches = ({ facts, kept }: { facts: CleanFacts; kept: readonly KeptWorktree[] }) => {
  if (facts.branches === null) {
    return null;
  }
  const checkedOut = [
    ...kept.flatMap(({ worktree }) => (worktree.branch === null ? [] : [worktree.branch])),
    ...facts.checkedOutElsewhere,
  ];
  const verdicts = facts.branches.branches.map((branch) => ({
    branch,
    reason: branchVerdict({ branch, facts, checkedOut }),
  }));
  return {
    defaultBranch: facts.branches.defaultBranch,
    delete: verdicts.flatMap(({ branch, reason }) => (reason === null ? [branch] : [])),
    kept: verdicts.flatMap(({ branch, reason }) => (reason === null ? [] : [{ branch, reason }])),
  };
};

// What clean would do, from what it found. Pure, so every rule is tested without git.
export const planClean = (facts: CleanFacts): CleanPlan => {
  const verdicts = facts.worktrees.map((worktree) => ({
    worktree,
    verdict: worktreeVerdict({ worktree, facts }),
  }));
  const removeWorktrees = verdicts.flatMap(({ worktree, verdict }): WorktreeRemoval[] =>
    verdict.action === 'remove' ? [{ worktree, force: verdict.force }] : [],
  );
  const pruneWorktrees = verdicts.flatMap(({ worktree, verdict }) =>
    verdict.action === 'prune' ? [worktree] : [],
  );
  const keptWorktrees = verdicts.flatMap(({ worktree, verdict }): KeptWorktree[] =>
    verdict.action === 'keep' ? [{ worktree, reason: verdict.reason }] : [],
  );
  return {
    removeWorktrees,
    pruneWorktrees,
    keptWorktrees,
    branches: planBranches({ facts, kept: keptWorktrees }),
  };
};

// Worktree folders left behind: on disk, and used by no live run.
export const leftoverCount = (plan: CleanPlan) =>
  plan.removeWorktrees.length +
  plan.keptWorktrees.filter(({ reason }) => reason !== WORKTREE_KEPT.live).length;
