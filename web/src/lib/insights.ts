import { isActive } from '#/run-view';
import { runCost, totalCost } from '#/shared';

import { runsInWindow } from './summary-window';
import type { RunRecord } from './types';

export const INSIGHT_METRICS = ['merged', 'cost', 'rework', 'first-try'] as const;

export type InsightMetric = (typeof INSIGHT_METRICS)[number];

export interface InsightStats {
  readonly finished: number;
  readonly merged: number;
  readonly costUsd: number | null;
  readonly rework: number;
  readonly firstTry: number;
}

export interface InsightRow extends InsightStats {
  readonly agent: string;
  readonly model: string;
}

// A run recorded before agents were chosen ran the default one.
export const agentName = (run: RunRecord): string => run.agent ?? 'default';

const isMerged = (run: RunRecord): boolean => run.status === 'done' && run.batch?.merge === true;

const reworkPasses = (run: RunRecord): number =>
  run.passes.filter((pass) => pass.reason === 'check-failed' || pass.reason === 'review-changes')
    .length;

const isFirstTry = (run: RunRecord): boolean => isMerged(run) && run.passes.length <= 1;

// The finished runs started in the last 7 days, in one project or all.
export const insightRuns = (options: {
  readonly runs: readonly RunRecord[];
  readonly project: string | null;
  readonly now: number;
}): readonly RunRecord[] =>
  runsInWindow({ runs: options.runs, window: '7d', now: options.now }).filter(
    (run) => !isActive(run.status) && (options.project === null || run.repo === options.project),
  );

export const insightStats = (runs: readonly RunRecord[]): InsightStats => ({
  finished: runs.length,
  merged: runs.filter(isMerged).length,
  costUsd: totalCost(runs),
  rework: runs.reduce((total, run) => total + reworkPasses(run), 0),
  firstTry: runs.filter(isFirstTry).length,
});

const groupKey = (run: RunRecord): string => JSON.stringify([agentName(run), run.model]);

export const insightRows = (runs: readonly RunRecord[]): readonly InsightRow[] =>
  [...new Set(runs.map(groupKey))]
    .map((key) => {
      const group = runs.filter((run) => groupKey(run) === key);
      const [first] = group;
      return {
        agent: first === undefined ? '' : agentName(first),
        model: first?.model ?? '',
        ...insightStats(group),
      };
    })
    .toSorted((a, b) => b.finished - a.finished);

const BEHIND: Readonly<Record<InsightMetric, (run: RunRecord) => boolean>> = {
  merged: isMerged,
  cost: (run) => runCost(run) !== null,
  rework: (run) => reworkPasses(run) > 0,
  'first-try': isFirstTry,
};

// The runs a number counts.
export const runsBehind = (options: {
  readonly runs: readonly RunRecord[];
  readonly metric: InsightMetric;
}): readonly RunRecord[] => options.runs.filter(BEHIND[options.metric]);
