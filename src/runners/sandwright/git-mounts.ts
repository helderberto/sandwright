import { dirname, join } from 'node:path';

// Git control files an agent could turn into code the host runs: hooks, config, where a worktree points.
const CONTROL_FILES = ['HEAD', 'commondir', 'gitdir', 'config.worktree'] as const;

export interface GitMounts {
  readonly readOnly: readonly string[];
  readonly writable: readonly string[];
  readonly writableFiles: readonly string[];
  readonly protectedPaths: readonly string[];
}

// Where a branch's loose ref and reflog live, relative to the git folder.
export const branchFolders = (branch: string): readonly string[] =>
  ['refs/heads', 'logs/refs/heads'].map((root) => dirname(join(root, branch)));

// What a commit in the worktree needs from the repo's git folder, and no more. The agent can write its own
// branch's ref and reflog, not a sibling's, so it can't move another branch.
export const gitMounts = ({
  worktree,
  commonDir,
  gitDir,
  branch,
}: {
  worktree: string;
  commonDir: string;
  gitDir: string;
  branch: string;
}): GitMounts => ({
  readOnly: [commonDir],
  writable: [join(commonDir, 'objects'), gitDir],
  writableFiles: ['refs/heads', 'logs/refs/heads'].map((root) => join(commonDir, root, branch)),
  protectedPaths: [join(worktree, '.git'), ...CONTROL_FILES.map((name) => join(gitDir, name))],
});
