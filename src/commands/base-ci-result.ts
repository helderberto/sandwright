import { setTimeout as sleep } from 'node:timers/promises';
import type { BaseChecks } from '#/issues';

export const CI_POLL_MS = 15_000;
// A required check that never reports, or a deployment gate, would keep a run waiting forever.
export const CI_MAX_WAIT_MS = 30 * 60_000;
export const CI_LOG_EVERY_MS = 5 * 60_000;

// The CI result of the base commit, waiting while it's pending, for at most maxWaitMs. A stopped
// wait reports aborted, so the caller ends without a local check. A wait that runs out reports
// timed-out, so the caller falls back to the local checks.
export const baseCiResult = async ({
  ci,
  sha,
  signal,
  pollMs = CI_POLL_MS,
  maxWaitMs = CI_MAX_WAIT_MS,
  logEveryMs = CI_LOG_EVERY_MS,
  waitedMs = 0,
  log = console.log,
}: {
  ci: (sha: string) => Promise<BaseChecks>;
  sha: string;
  signal: AbortSignal;
  pollMs?: number;
  maxWaitMs?: number;
  logEveryMs?: number;
  waitedMs?: number;
  log?: (line: string) => void;
}): Promise<BaseChecks | { readonly state: 'aborted' } | { readonly state: 'timed-out' }> => {
  const result = await ci(sha);
  if (result.state !== 'pending') {
    return result;
  }
  if (waitedMs >= maxWaitMs) {
    return { state: 'timed-out' };
  }
  if (waitedMs % logEveryMs === 0) {
    log(`preflight  waiting for CI on ${sha.slice(0, 8)} (${waitedMs / 1000}s so far)`);
  }
  const waited = await sleep(pollMs, true, { signal }).catch(() => false);
  return waited
    ? baseCiResult({
        ci,
        sha,
        signal,
        pollMs,
        maxWaitMs,
        logEveryMs,
        waitedMs: waitedMs + pollMs,
        log,
      })
    : { state: 'aborted' };
};
