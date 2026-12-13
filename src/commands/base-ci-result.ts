import { setTimeout as sleep } from 'node:timers/promises';
import type { BaseChecks } from '#/issues';

export const CI_POLL_MS = 15_000;

// The CI result of the base commit, waiting while it's pending. A stopped wait reports none,
// so the caller falls back to its local check, which a stopped run ends at once.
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
}): Promise<BaseChecks> => {
  const result = await ci(sha);
  if (result.state !== 'pending') {
    return result;
  }
  const waited = await sleep(pollMs, true, { signal }).catch(() => false);
  return waited ? baseCiResult({ ci, sha, signal, pollMs }) : { state: 'none' };
};
