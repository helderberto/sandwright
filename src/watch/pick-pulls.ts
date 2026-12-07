import type { StalePull } from '#/catch-up';
import type { PickedPull, PullAttempt } from './types.ts';

const MAX_ATTEMPTS = 2;

// A stale pull request gets two catch-ups for each commit the default branch moves to.
export const pickPulls = ({
  stale,
  head,
  running,
  busy,
  attempts,
}: {
  stale: readonly StalePull[];
  head: string;
  running: readonly number[];
  // Issues with a run in flight, which works on their pull request's branch.
  busy: readonly number[];
  attempts: readonly PullAttempt[];
}): readonly PickedPull[] =>
  stale
    .filter(
      ({ pull, issues }) =>
        !running.includes(pull) && !issues.some((issue) => busy.includes(issue)),
    )
    .map((found) => ({
      found,
      past: attempts.filter((attempt) => attempt.pull === found.pull && attempt.head === head),
    }))
    .filter(({ past }) => past.length < MAX_ATTEMPTS && past.every(({ ok }) => !ok))
    .map(({ found, past }) => ({ stale: found, retry: past.length > 0 }));
