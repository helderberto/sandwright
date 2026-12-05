export interface ListedWorktree {
  readonly path: string;
  readonly branch: string | null;
  readonly locked: boolean;
}

const BRANCH_REF = 'refs/heads/';

const valueOf = ({ lines, key }: { lines: readonly string[]; key: string }) => {
  const line = lines.find((entry) => entry === key || entry.startsWith(`${key} `));
  return line === undefined ? null : line.slice(key.length + 1);
};

// Reads `git worktree list --porcelain`: blocks of `key value` lines, a blank line apart.
export const parseWorktreeList = (output: string): readonly ListedWorktree[] =>
  output
    .split(/\n\s*\n/)
    .map((block) => block.split('\n').filter((line) => line !== ''))
    .flatMap((lines) => {
      const path = valueOf({ lines, key: 'worktree' });
      if (path === null) {
        return [];
      }
      const ref = valueOf({ lines, key: 'branch' });
      return [
        {
          path,
          branch: ref?.startsWith(BRANCH_REF) === true ? ref.slice(BRANCH_REF.length) : null,
          locked: valueOf({ lines, key: 'locked' }) !== null,
        },
      ];
    });
