import { COST_LABEL, formatCost } from '#/shared';

import type { InsightMetric, InsightStats } from './insights';

export interface InsightValue {
  readonly metric: InsightMetric;
  readonly label: string;
  readonly value: string;
  readonly detail: string;
  // The share drawn as a bar, from 0 to 1. Null for a number that is no share.
  readonly rate: number | null;
}

export const INSIGHT_LABELS: Readonly<Record<InsightMetric, string>> = {
  merged: 'Merged',
  cost: 'Cost per merged PR',
  rework: 'Rework passes',
  'first-try': 'First try',
};

const share = (part: number, whole: number): number | null => (whole === 0 ? null : part / whole);

const percent = (rate: number | null): string =>
  rate === null ? '–' : `${Math.round(rate * 100)}%`;

const costPerMerge = ({ costUsd, merged }: InsightStats): string =>
  costUsd === null || merged === 0 ? '–' : formatCost(costUsd / merged);

export const insightValues = (stats: InsightStats): readonly InsightValue[] => {
  const merged = share(stats.merged, stats.finished);
  const firstTry = share(stats.firstTry, stats.merged);
  return [
    {
      metric: 'merged',
      label: INSIGHT_LABELS.merged,
      value: percent(merged),
      detail: `${stats.merged} of ${stats.finished} runs`,
      rate: merged,
    },
    {
      metric: 'cost',
      label: INSIGHT_LABELS.cost,
      value: costPerMerge(stats),
      detail:
        stats.costUsd === null
          ? 'no cost reported'
          : `${formatCost(stats.costUsd)} in all, ${COST_LABEL}`,
      rate: null,
    },
    {
      metric: 'rework',
      label: INSIGHT_LABELS.rework,
      value: String(stats.rework),
      detail: 'checks or reviews sent back',
      rate: null,
    },
    {
      metric: 'first-try',
      label: INSIGHT_LABELS['first-try'],
      value: percent(firstTry),
      detail: `${stats.firstTry} of ${stats.merged} merged`,
      rate: firstTry,
    },
  ];
};
