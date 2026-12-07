import type { Issue } from '#/issues';
import type { Attempt, PickedIssue } from './types.ts';

const MAX_ATTEMPTS = 2;

// An issue runs once per watch, and once more if that run failed.
export const pickReady = ({
  ready,
  running,
  attempts,
}: {
  ready: readonly Issue[];
  running: readonly number[];
  attempts: readonly Attempt[];
}): readonly PickedIssue[] =>
  ready
    .filter(({ number }) => !running.includes(number))
    .map((issue) => ({ issue, past: attempts.filter((attempt) => attempt.issue === issue.number) }))
    .filter(({ past }) => past.length < MAX_ATTEMPTS && past.every(({ ok }) => !ok))
    .map(({ issue, past }) => ({ issue, retry: past.length > 0 }));
