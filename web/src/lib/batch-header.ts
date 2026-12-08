import { formatDuration, formatRelative } from '#/run-view';
import { budgetLeft } from '#/run-view';
import { isActive, needsAttention } from '#/run-view';
import type { IssueQueue, MachineWatch, RunRecord } from './types';

export interface BatchProgress {
  readonly finished: number;
  readonly total: number;
  readonly text: string;
}

const DAY = 86_400_000;
const OUTCOME_ORDER = ['merged', 'done', 'needs attention'];

const isLive = (runs: readonly RunRecord[]): boolean => runs.some((run) => isActive(run.status));

const batchOf = (runs: readonly RunRecord[]) =>
  runs.find((run) => run.batch !== null)?.batch ?? null;

export const batchProgress = (runs: readonly RunRecord[]): BatchProgress => {
  const finished = runs.filter((run) => !isActive(run.status)).length;
  return { finished, total: runs.length, text: `${finished} of ${runs.length} done` };
};

export const batchBudget = ({
  runs,
  now,
}: {
  runs: readonly RunRecord[];
  now: number;
}): string | null => {
  const batch = batchOf(runs);
  const left = batch === null || !isLive(runs) ? null : budgetLeft({ batch, now });
  return left === null ? null : `${formatDuration(left)} left`;
};

export const batchMode = (runs: readonly RunRecord[]): string | null => {
  const batch = batchOf(runs);
  if (batch === null) {
    return null;
  }
  return batch.merge ? 'merges' : 'waits for review';
};

const outcomeOf = (run: RunRecord): string => {
  if (needsAttention(run)) {
    return 'needs attention';
  }
  if (run.status === 'done' && run.batch?.merge === true) {
    return 'merged';
  }
  return run.status;
};

const rank = (outcome: string): number => {
  const index = OUTCOME_ORDER.indexOf(outcome);
  return index === -1 ? OUTCOME_ORDER.length : index;
};

export const batchOutcome = (runs: readonly RunRecord[]): string =>
  [...Map.groupBy(runs, outcomeOf)]
    .toSorted(([a], [b]) => rank(a) - rank(b))
    .map(([outcome, members]) => `${members.length} ${outcome}`)
    .join(' · ');

export const watchLine = ({
  watch,
  queues,
  now,
}: {
  watch: MachineWatch;
  queues: readonly IssueQueue[];
  now: number;
}): string => {
  const queue = queues.find((candidate) => candidate.repo === watch.repo);
  return queue === undefined
    ? 'watching'
    : `watching · checked ${formatRelative(queue.checkedAt, now)}`;
};

const lastFinish = (runs: readonly RunRecord[]): number =>
  Math.max(...runs.map((run) => Date.parse(run.finishedAt ?? run.queuedAt)));

// A finished batch folds to its outcome after a day, or at once when the setting asks.
export const startsCollapsed = ({
  runs,
  now,
  collapseFinished,
  watching,
}: {
  runs: readonly RunRecord[];
  now: number;
  collapseFinished: boolean;
  watching: boolean;
}): boolean => !watching && !isLive(runs) && (collapseFinished || now - lastFinish(runs) > DAY);
