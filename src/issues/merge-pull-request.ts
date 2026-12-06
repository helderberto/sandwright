import type { Exec } from '#/exec';

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Merges now, or, when branch protection holds it back, once GitHub's required checks pass.
export const mergePullRequest = async ({ gh, url }: { gh: Exec; url: string }) => {
  try {
    await gh(['pr', 'merge', url, '--squash']);
    return 'merged';
  } catch (direct) {
    try {
      await gh(['pr', 'merge', url, '--squash', '--auto']);
      return 'auto-merge on';
    } catch (auto) {
      throw new Error(`${message(direct)}, and auto-merge failed: ${message(auto)}`, {
        cause: auto,
      });
    }
  }
};
