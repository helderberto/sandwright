import { stopKind, type RunRecord } from '#/shared';
import { STREAK } from './constants.ts';
import { failureCause } from './failure-cause.ts';
import type { Streak } from './types.ts';

const ENDED = new Set<string>(['done', 'failed', 'incomplete', 'blocked']);

const endedAt = (record: RunRecord) => Date.parse(record.finishedAt ?? record.queuedAt);

// The project's newest runs, when all STREAK of them ended with the same cause. Newest first.
// Runs that ended before since, such as before a resume, don't count, and neither do machine
// stops, which retry on their own. A run that got through, or whose cause is unknown, ends the streak.
export const sameCauseStreak = ({
  records,
  repo,
  since,
}: {
  records: readonly RunRecord[];
  repo: string;
  since: string;
}): Streak | null => {
  const runs = records
    .filter((record) => record.repo === repo && ENDED.has(record.status))
    .filter((record) => endedAt(record) > Date.parse(since))
    .filter((record) => stopKind(record) !== 'machine')
    .toSorted((a, b) => endedAt(b) - endedAt(a))
    .slice(0, STREAK);
  const cause = runs[0] === undefined ? null : failureCause(runs[0]);
  if (cause === null || runs.length < STREAK) {
    return null;
  }
  return runs.every((run) => failureCause(run) === cause) ? { cause, runs } : null;
};
