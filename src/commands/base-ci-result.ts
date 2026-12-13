import { setTimeout as sleep } from 'node:timers/promises';
import type { BaseChecks } from '#/issues';

export const CI_POLL_MS = 15_000;

// The CI result of the base commit, waiting while it's pending. A stopped wait reports aborted,
// so the caller ends without a local check.
export const baseCiResult = async ({
  ci,
  sha,
  signal,
  pollMs = CI_POLL_MS,
}: {
  ci: (sha: string) => Promise<BaseChecks>;
  sha: string;
  signal: AbortSignal;
  pollMs?: number;
}): Promise<BaseChecks | { readonly state: 'aborted' }> => {
  const result = await ci(sha);
  if (result.state !== 'pending') {
    return result;
  }
  const waited = await sleep(pollMs, true, { signal }).catch(() => false);
  return waited ? baseCiResult({ ci, sha, signal, pollMs }) : { state: 'aborted' };
};
