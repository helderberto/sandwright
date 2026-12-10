// A branch's worktree is named after it, with slashes turned to tildes: git refuses a tilde in a branch name, so two branches never share a folder.
export const worktreeOf = ({ repo, branch }: { repo: string; branch: string }): string =>
  `${repo}/.sandwright/worktrees/${branch.replaceAll('/', '~')}`;

// Where runs before the rename kept it, with dashes that could make two branches share a folder. Those worktrees stay where they are.
export const legacyWorktreeOf = ({ repo, branch }: { repo: string; branch: string }): string =>
  `${repo}/.sandcastle/worktrees/${branch.replaceAll('/', '-')}`;
