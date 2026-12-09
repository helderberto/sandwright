// A branch's worktree is named after it, with slashes turned to dashes.
export const worktreeOf = ({ repo, branch }: { repo: string; branch: string }): string =>
  `${repo}/.sandcastle/worktrees/${branch.replaceAll('/', '-')}`;
