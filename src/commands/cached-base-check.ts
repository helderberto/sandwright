import type { Job } from '#/shared';
import { cachedPreflight } from './shared-preflight.ts';

// Whether a check fails on a base sha, read from the stored preflight. The preflight stops at its
// first failing check, so only the checks before it are known to pass. Null when it can't say.
export const cachedBaseCheck =
  ({ dir, job }: { dir: string; job: Pick<Job, 'repo' | 'checks'> }) =>
  async ({ sha, command }: { sha: string; command: string }) => {
    const result = await cachedPreflight({ dir, key: { repo: job.repo, sha, checks: job.checks } });
    const at = job.checks.indexOf(command);
    if (result === null || 'aborted' in result || at === -1) {
      return null;
    }
    if (result.passed) {
      return false;
    }
    if (result.failure.command === command) {
      return true;
    }
    return at < job.checks.indexOf(result.failure.command) ? false : null;
  };
