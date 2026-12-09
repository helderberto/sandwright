import type { Exec } from '#/exec';

// The branch stays, for reference: no --delete-branch.
export const closeStuckPull = async ({
  gh,
  number,
  reason,
}: {
  gh: Exec;
  number: number;
  reason: string;
}) => {
  await gh([
    'pr',
    'close',
    String(number),
    '--comment',
    `sandwright closed this pull request: it couldn't catch up with the default branch (${reason}). The branch stays for reference, and the issue runs again from the current default branch.`,
  ]);
};
