import { worktreeOf } from '#/shared';
import type { RunBatch, RunRecord } from './types.ts';

const THOUSAND = 1000;
const MILLION = THOUSAND * THOUSAND;

export const worktreePath = (run: RunRecord): string => worktreeOf(run);

export const budgetLeft = (options: {
  readonly batch: RunBatch;
  readonly now: number;
}): number | null => {
  const { budgetEndsAt } = options.batch;
  return budgetEndsAt === null ? null : Math.max(0, Date.parse(budgetEndsAt) - options.now);
};

const shortened = (count: number, unit: number) => `${Number((count / unit).toFixed(1))}`;

export const formatTokens = (count: number): string => {
  if (count >= MILLION) {
    return `${shortened(count, MILLION)}M`;
  }
  return count >= THOUSAND ? `${shortened(count, THOUSAND)}k` : String(count);
};
