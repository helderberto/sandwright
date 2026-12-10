import type { BRANCH_KEPT, WORKTREE_KEPT } from './constants.ts';

export interface CleanArgs {
  readonly repo: string;
  readonly branches: boolean;
  readonly force: boolean;
  readonly yes: boolean;
}

// One folder under .sandwright/worktrees/ or .sandcastle/worktrees/, or a worktree git lists there.
export interface WorktreeFact {
  readonly path: string;
  readonly name: string;
  readonly branch: string | null;
  // git worktree list knows it.
  readonly registered: boolean;
  // Its folder is on disk.
  readonly exists: boolean;
  readonly locked: boolean;
  readonly dirtyFiles: number;
}

export interface BranchFact {
  readonly name: string;
  // Commits it has that the default branch doesn't.
  readonly ahead: number;
  // git branch -d only deletes a branch merged into the current one.
  readonly mergedIntoHead: boolean;
}

export interface BranchFacts {
  readonly defaultBranch: string;
  readonly branches: readonly BranchFact[];
}

export interface RepoFacts {
  readonly worktrees: readonly WorktreeFact[];
  // Branches checked out in worktrees outside those folders.
  readonly checkedOutElsewhere: readonly string[];
  readonly currentBranch: string | null;
  // Null unless --branches.
  readonly branches: BranchFacts | null;
}

export interface CleanFacts extends RepoFacts {
  readonly liveBranches: readonly string[];
  readonly force: boolean;
}

export type WorktreeKept = (typeof WORKTREE_KEPT)[keyof typeof WORKTREE_KEPT];
export type BranchKept = (typeof BRANCH_KEPT)[keyof typeof BRANCH_KEPT];

export interface WorktreeRemoval {
  readonly worktree: WorktreeFact;
  readonly force: boolean;
}

export interface KeptWorktree {
  readonly worktree: WorktreeFact;
  readonly reason: WorktreeKept;
}

export interface KeptBranch {
  readonly branch: BranchFact;
  readonly reason: BranchKept;
}

export interface CleanPlan {
  readonly removeWorktrees: readonly WorktreeRemoval[];
  // Worktrees git still lists, whose folder is gone: git worktree prune forgets them.
  readonly pruneWorktrees: readonly WorktreeFact[];
  readonly keptWorktrees: readonly KeptWorktree[];
  // Null unless --branches.
  readonly branches: {
    readonly defaultBranch: string;
    readonly delete: readonly BranchFact[];
    readonly kept: readonly KeptBranch[];
  } | null;
}

export interface CleanResult {
  readonly plan: CleanPlan;
  readonly applied: boolean;
  readonly errors: readonly string[];
}
