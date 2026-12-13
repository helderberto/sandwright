import { formatDuration } from '#/run-view';
import { budgetLeft } from '#/run-view';
import type { MachineWatch, RunBatch, RunRecord } from './types';

export type LimitLevel = 'none' | 'ok' | 'low' | 'out';

export interface Limit {
  readonly kind: 'batch' | 'watch';
  readonly batchId: string;
  readonly project: string;
  readonly level: LimitLevel;
  readonly text: string;
  // The runs the budget stopped, when it ran out.
  readonly stopped: readonly string[];
}

const LOW_SHARE = 0.1;
const LIVE = new Set(['queued', 'running', 'paused']);
const BUDGET_EXCEEDED = /^Budget exceeded/;

const projectName = (repo: string): string =>
  repo.split(/[\\/]/).findLast((part) => part !== '') ?? repo;

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;

const levelOf = ({ left, total }: { left: number; total: number | null }): LimitLevel => {
  if (left <= 0) {
    return 'out';
  }
  return total !== null && left < total * LOW_SHARE ? 'low' : 'ok';
};

const stoppedByBudget = (run: RunRecord): boolean =>
  run.status === 'stopped' && run.resolvedAt === null && BUDGET_EXCEEDED.test(run.error ?? '');

const batchText = ({ left, budget }: { left: number; budget: RunBatch['budget'] }): string =>
  budget === null
    ? `${formatDuration(left)} left`
    : `${formatDuration(left)} of ${formatDuration(budget.ms)} left`;

const batchLimit = ({
  runs,
  now,
  dailyBudgeted,
}: {
  runs: readonly RunRecord[];
  now: number;
  dailyBudgeted: ReadonlySet<string>;
}): Limit | null => {
  const [first] = runs;
  const batch = runs.find((run) => run.batch !== null)?.batch ?? null;
  if (first === undefined || batch === null) {
    return null;
  }
  const stopped = runs.filter(stoppedByBudget).map((run) => run.id);
  const isLive = runs.some((run) => LIVE.has(run.status));
  const left = budgetLeft({ batch, now });
  const base = { kind: 'batch', batchId: first.batchId, project: projectName(first.repo) } as const;
  if (left === null) {
    return isLive && !dailyBudgeted.has(first.batchId)
      ? { ...base, level: 'none', text: 'No time limit: runs until your plan limit', stopped }
      : null;
  }
  const level = levelOf({ left, total: batch.budget?.ms ?? null });
  if (level === 'out') {
    return isLive || stopped.length > 0
      ? {
          ...base,
          level,
          text:
            stopped.length === 0
              ? 'Budget ran out'
              : `Budget ran out, stopped ${plural(stopped.length, 'run')}`,
          stopped,
        }
      : null;
  }
  return isLive
    ? { ...base, level, text: batchText({ left, budget: batch.budget }), stopped }
    : null;
};

const dayOf = (time: number): string => new Date(time).toDateString();

// Matches the watch: a run's time counts on the day it finished, from when it was queued.
export const usedToday = ({ runs, now }: { runs: readonly RunRecord[]; now: number }): number =>
  runs
    .filter((run) => run.finishedAt !== null && dayOf(Date.parse(run.finishedAt)) === dayOf(now))
    .reduce((sum, run) => sum + Date.parse(run.finishedAt ?? '') - Date.parse(run.queuedAt), 0);

const watchLimit = ({
  watch,
  runs,
  now,
}: {
  watch: MachineWatch;
  runs: readonly RunRecord[];
  now: number;
}): Limit | null => {
  const total = watch.dailyBudgetMs;
  if (total === null) {
    return null;
  }
  const used = usedToday({ runs: runs.filter((run) => run.batchId === watch.batchId), now });
  const left = Math.max(0, total - used);
  const level = levelOf({ left, total });
  const text =
    level === 'out'
      ? 'Daily budget used up, waits for tomorrow'
      : `${formatDuration(used)} of ${formatDuration(total)} used today, ${formatDuration(left)} left`;
  return {
    kind: 'watch',
    batchId: watch.batchId,
    project: projectName(watch.repo),
    level,
    text,
    stopped: [],
  };
};

// Each batch's budget, and each watch's daily budget, across every project on the machine.
export const limits = ({
  runs,
  watches,
  now,
}: {
  runs: readonly RunRecord[];
  watches: readonly MachineWatch[];
  now: number;
}): readonly Limit[] => {
  const dailyBudgeted = new Set(
    watches.filter((watch) => watch.dailyBudgetMs !== null).map((watch) => watch.batchId),
  );
  return [
    ...[...Map.groupBy(runs, (run) => run.batchId).values()].flatMap(
      (batchRuns) => batchLimit({ runs: batchRuns, now, dailyBudgeted }) ?? [],
    ),
    ...watches.flatMap((watch) => watchLimit({ watch, runs, now }) ?? []),
  ];
};
