import type { Exec } from '#/exec';
import type { Settings } from '#/shared';

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// The branch is deleted on GitHub only: gh would also try its local copy, which a worktree holds.
const deleteRemoteBranch = (gh: Exec, branch: string) =>
  gh(['api', '-X', 'DELETE', `repos/{owner}/{repo}/git/refs/heads/${branch}`]).catch(() => '');

// Merges now, or, when branch protection holds it back, once GitHub's required checks pass.
export const mergePullRequest = async ({
  gh,
  url,
  branch,
  settings,
}: {
  gh: Exec;
  url: string;
  // Without it, nothing is deleted.
  branch?: string;
  settings: Settings['merge'];
}) => {
  const method = `--${settings.method}`;
  try {
    await gh(['pr', 'merge', url, method]);
    if (settings.deleteBranch && branch !== undefined) {
      await deleteRemoteBranch(gh, branch);
    }
    return 'merged';
  } catch (direct) {
    try {
      await gh([
        'pr',
        'merge',
        url,
        method,
        '--auto',
        ...(settings.deleteBranch && branch !== undefined ? ['--delete-branch'] : []),
      ]);
      return 'auto-merge on';
    } catch (auto) {
      throw new Error(`${message(direct)}, and auto-merge failed: ${message(auto)}`, {
        cause: auto,
      });
    }
  }
};
